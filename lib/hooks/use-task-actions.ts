"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";
import { useIdentity } from "@/components/identity/identity-provider";
import { planInsert } from "@/lib/board/ranks";
import { celebrateTaskDone } from "@/lib/fun";
import { fetchTaskCard, insertTask, patchTask, setTaskDeleted, type NewTask, type TaskPatch } from "@/lib/queries/tasks";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import type { TaskCard } from "@/lib/types";
import { queryKeys } from "./query-keys";
import { useLookups } from "./use-workspace-data";

function applyPatch(task: TaskCard, patch: TaskPatch): TaskCard {
  const { description: _description, ...cardPatch } = patch;
  void _description; // descriptions aren't part of the board card
  return { ...task, ...cardPatch };
}

type MoveInput = {
  task: TaskCard;
  toStatusId: string;
  /** Visible cards of the target column, sorted, WITHOUT the moved task. */
  columnTasks: TaskCard[];
  toIndex: number;
  /** Extra changes that come with the move (e.g. new assignee when dropped in another swimlane). */
  alsoPatch?: TaskPatch;
};

export function useTaskActions() {
  const queryClient = useQueryClient();
  const { workspace, me } = useIdentity();
  const { statusById } = useLookups();
  const tasksKey = queryKeys.tasks(workspace.id);
  const actorId = me?.id ?? null;

  const snapshot = useCallback(() => queryClient.getQueryData<TaskCard[]>(tasksKey), [queryClient, tasksKey]);
  const restore = useCallback(
    (previous: TaskCard[] | undefined) => queryClient.setQueryData(tasksKey, previous),
    [queryClient, tasksKey],
  );
  const mapTasks = useCallback(
    (fn: (task: TaskCard) => TaskCard) =>
      queryClient.setQueryData<TaskCard[]>(tasksKey, (old) => old?.map(fn)),
    [queryClient, tasksKey],
  );
  const refreshActivity = useCallback(
    (taskId: string) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.activity(taskId) });
      void queryClient.invalidateQueries({ queryKey: ["task-detail"] });
    },
    [queryClient],
  );

  const celebrateIfDone = useCallback(
    (task: TaskCard, toStatusId: string) => {
      const from = statusById.get(task.statusId)?.category;
      const to = statusById.get(toStatusId)?.category;
      if (to === "done" && from !== "done") celebrateTaskDone(task.key);
    },
    [statusById],
  );

  /** Change one or more fields of a task (optimistic, rolls back on error). */
  const updateTask = useCallback(
    async (task: TaskCard, patch: TaskPatch): Promise<boolean> => {
      const previous = snapshot();
      mapTasks((t) => (t.id === task.id ? applyPatch(t, patch) : t));
      try {
        await patchTask(getBrowserSupabase(), task.id, patch, actorId);
        if (patch.statusId) celebrateIfDone(task, patch.statusId);
        refreshActivity(task.id);
        return true;
      } catch (error) {
        restore(previous);
        toast.error(`Couldn't update ${task.key}: ${error instanceof Error ? error.message : "unknown error"}`);
        return false;
      }
    },
    [actorId, celebrateIfDone, mapTasks, refreshActivity, restore, snapshot],
  );

  /** Move a card to a column position (and ranks) with an undo toast. */
  const moveTask = useCallback(
    async ({ task, toStatusId, columnTasks, toIndex, alsoPatch }: MoveInput): Promise<boolean> => {
      const plan = planInsert(columnTasks, toIndex);
      const patch: TaskPatch = { ...alsoPatch, statusId: toStatusId, boardRank: plan.rank };
      const previous = snapshot();
      const before = { statusId: task.statusId, boardRank: task.boardRank, ...revertFor(task, alsoPatch) };

      mapTasks((t) => {
        if (t.id === task.id) return applyPatch(t, patch);
        const rank = plan.rerank[t.id];
        return rank ? { ...t, boardRank: rank } : t;
      });

      try {
        const supabase = getBrowserSupabase();
        await patchTask(supabase, task.id, patch, actorId);
        await Promise.all(
          Object.entries(plan.rerank).map(([id, boardRank]) => patchTask(supabase, id, { boardRank }, actorId)),
        );
        refreshActivity(task.id);
      } catch (error) {
        restore(previous);
        toast.error(`Couldn't move ${task.key}: ${error instanceof Error ? error.message : "unknown error"}`);
        return false;
      }

      celebrateIfDone(task, toStatusId);
      if (toStatusId !== task.statusId) {
        const target = statusById.get(toStatusId);
        toast(`Moved ${task.key} to ${target?.emoji ?? ""} ${target?.name ?? "new column"}`, {
          duration: 5000,
          action: { label: "Undo", onClick: () => void updateTask({ ...task, ...patch }, before) },
        });
      }
      return true;
    },
    [actorId, celebrateIfDone, mapTasks, refreshActivity, restore, snapshot, statusById, updateTask],
  );

  /** Create a task and add it to the board. Returns the new card, or null on failure. */
  const createTask = useCallback(
    async (input: NewTask): Promise<TaskCard | null> => {
      try {
        const supabase = getBrowserSupabase();
        const id = await insertTask(supabase, input, actorId);
        const card = await fetchTaskCard(supabase, id);
        if (card) {
          queryClient.setQueryData<TaskCard[]>(tasksKey, (old) =>
            old && !old.some((t) => t.id === card.id) ? [...old, card] : old,
          );
        }
        return card;
      } catch (error) {
        toast.error(`Couldn't create the task: ${error instanceof Error ? error.message : "unknown error"}`);
        return null;
      }
    },
    [actorId, queryClient, tasksKey],
  );

  /** Soft-delete with a 5-second undo. */
  const deleteTask = useCallback(
    async (task: TaskCard): Promise<void> => {
      const previous = snapshot();
      queryClient.setQueryData<TaskCard[]>(tasksKey, (old) => old?.filter((t) => t.id !== task.id));
      try {
        await setTaskDeleted(getBrowserSupabase(), task.id, true, actorId);
      } catch (error) {
        restore(previous);
        toast.error(`Couldn't delete ${task.key}: ${error instanceof Error ? error.message : "unknown error"}`);
        return;
      }
      toast(`Deleted ${task.key}`, {
        duration: 5000,
        action: {
          label: "Undo",
          onClick: async () => {
            try {
              const supabase = getBrowserSupabase();
              await setTaskDeleted(supabase, task.id, false, actorId);
              const card = await fetchTaskCard(supabase, task.id);
              if (card) {
                queryClient.setQueryData<TaskCard[]>(tasksKey, (old) =>
                  old && !old.some((t) => t.id === card.id) ? [...old, card] : old,
                );
              }
            } catch {
              toast.error(`Couldn't restore ${task.key}`);
            }
          },
        },
      });
    },
    [actorId, queryClient, restore, snapshot, tasksKey],
  );

  /** Copy a task (title, type, priority, assignee, cycle, dates) to the bottom of its column. */
  const duplicateTask = useCallback(
    async (task: TaskCard, column: TaskCard[]): Promise<TaskCard | null> => {
      const plan = planInsert(column, column.length);
      const copy = await createTask({
        projectId: task.projectId,
        title: `${task.title} (copy)`,
        type: task.type,
        statusId: task.statusId,
        priority: task.priority,
        assigneeId: task.assigneeId,
        cycleId: task.cycleId,
        boardRank: plan.rank,
        dueDate: task.dueDate,
        publishDate: task.publishDate,
        platform: task.platform,
        estimateMinutes: task.estimateMinutes,
      });
      if (copy) toast.success(`Duplicated as ${copy.key}`);
      return copy;
    },
    [createTask],
  );

  return { updateTask, moveTask, createTask, deleteTask, duplicateTask };
}

/** The old values of whatever `alsoPatch` changes, so an undo can restore them. */
function revertFor(task: TaskCard, alsoPatch: TaskPatch | undefined): TaskPatch {
  const revert: TaskPatch = {};
  if (alsoPatch?.assigneeId !== undefined) revert.assigneeId = task.assigneeId;
  if (alsoPatch?.priority !== undefined) revert.priority = task.priority;
  return revert;
}
