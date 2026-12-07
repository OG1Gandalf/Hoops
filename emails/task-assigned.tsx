import { Text } from "@react-email/components";
import { CtaButton, EmailLayout, escapeText } from "./layout";

export type TaskAssignedEmailProps = {
  assignerName: string;
  taskKey: string;
  title: string;
  projectName: string;
  clientName: string;
  type: string;
  priority: string;
  dueLabel: string | null;
  publishLabel: string | null;
  descriptionPreview: string;
  taskUrl: string;
  settingsUrl: string;
};

export function TaskAssignedEmail(props: TaskAssignedEmailProps) {
  return (
    <EmailLayout
      preview={`New task: ${props.taskKey} · ${props.title}`}
      footerReason="You received this because a task was assigned to you."
      settingsUrl={props.settingsUrl}
    >
      <Text style={{ color: "#0f172a", fontSize: 18, fontWeight: 800, margin: "0 0 12px" }}>
        New task assigned
      </Text>
      <Text style={{ color: "#334155", fontSize: 14, lineHeight: "22px", margin: "0 0 12px" }}>
        <strong>{escapeText(props.assignerName)}</strong> assigned you{" "}
        <strong>
          {escapeText(props.taskKey)} · {escapeText(props.title)}
        </strong>
        .
      </Text>
      <Text style={{ color: "#475569", fontSize: 13, lineHeight: "20px", margin: 0 }}>
        {props.clientName ? (
          <>
            Client: {escapeText(props.clientName)}
            <br />
          </>
        ) : null}
        Project: {escapeText(props.projectName || "—")}
        <br />
        Type: {escapeText(props.type)} · Priority: {escapeText(props.priority)}
        {props.dueLabel ? (
          <>
            <br />
            Due {escapeText(props.dueLabel)}
          </>
        ) : null}
        {props.publishLabel ? (
          <>
            <br />
            Publish {escapeText(props.publishLabel)}
          </>
        ) : null}
      </Text>
      {props.descriptionPreview ? (
        <Text style={{ color: "#64748b", fontSize: 13, lineHeight: "20px", margin: "16px 0 0" }}>
          {escapeText(props.descriptionPreview)}
        </Text>
      ) : null}
      <CtaButton href={props.taskUrl} label="Open task" />
    </EmailLayout>
  );
}

export function taskAssignedEmailText(props: TaskAssignedEmailProps): string {
  return [
    `${props.assignerName} assigned you ${props.taskKey} · ${props.title}`,
    props.clientName ? `Client: ${props.clientName}` : null,
    `Project: ${props.projectName || "—"}`,
    `Type: ${props.type} · Priority: ${props.priority}`,
    props.dueLabel ? `Due ${props.dueLabel}` : null,
    props.publishLabel ? `Publish ${props.publishLabel}` : null,
    props.descriptionPreview || null,
    "",
    `Open task: ${props.taskUrl}`,
    `Notification settings: ${props.settingsUrl}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export type DigestTask = {
  taskKey: string;
  title: string;
  projectName: string;
  dueLabel: string | null;
  taskUrl: string;
};

export type TaskAssignedDigestProps = {
  assignerName: string;
  tasks: DigestTask[];
  settingsUrl: string;
};

export function TaskAssignedDigestEmail(props: TaskAssignedDigestProps) {
  const count = props.tasks.length;
  return (
    <EmailLayout
      preview={`${props.assignerName} assigned you ${count} new tasks`}
      footerReason="You received this because tasks were assigned to you."
      settingsUrl={props.settingsUrl}
    >
      <Text style={{ color: "#0f172a", fontSize: 18, fontWeight: 800, margin: "0 0 12px" }}>
        {escapeText(props.assignerName)} assigned you {count} new tasks
      </Text>
      {props.tasks.map((t) => (
        <Text key={t.taskKey} style={{ color: "#334155", fontSize: 13, lineHeight: "20px", margin: "0 0 10px" }}>
          <strong>
            {escapeText(t.taskKey)} · {escapeText(t.title)}
          </strong>
          <br />
          {escapeText(t.projectName || "—")}
          {t.dueLabel ? ` · Due ${escapeText(t.dueLabel)}` : ""}
          <br />
          <a href={t.taskUrl} style={{ color: "#ea580c" }}>
            Open
          </a>
        </Text>
      ))}
    </EmailLayout>
  );
}

export function taskAssignedDigestText(props: TaskAssignedDigestProps): string {
  const lines = [
    `${props.assignerName} assigned you ${props.tasks.length} new tasks`,
    "",
    ...props.tasks.map(
      (t) =>
        `- ${t.taskKey} · ${t.title} (${t.projectName || "—"}${t.dueLabel ? `; due ${t.dueLabel}` : ""}) ${t.taskUrl}`,
    ),
    "",
    `Notification settings: ${props.settingsUrl}`,
  ];
  return lines.join("\n");
}
