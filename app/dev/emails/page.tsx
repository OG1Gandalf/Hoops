import { InviteEmail } from "@/emails/invite";
import { TaskAssignedDigestEmail, TaskAssignedEmail } from "@/emails/task-assigned";
import { WelcomeEmail } from "@/emails/welcome";

export const dynamic = "force-dynamic";

/** Local/dev preview of React Email templates. Blocked in production. */
export default function DevEmailsPage() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_EMAIL_PREVIEW !== "true") {
    return (
      <main className="grid min-h-dvh place-items-center p-8 text-sm text-muted-foreground">
        Email previews are disabled in production.
      </main>
    );
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return (
    <main className="mx-auto max-w-3xl space-y-10 bg-slate-100 p-6">
      <h1 className="text-2xl font-extrabold">Email previews</h1>
      <section className="overflow-hidden rounded-2xl bg-white shadow">
        <h2 className="border-b px-4 py-2 text-sm font-bold">Welcome</h2>
        <WelcomeEmail firstName="Priya" homeUrl={`${site}/home`} />
      </section>
      <section className="overflow-hidden rounded-2xl bg-white shadow">
        <h2 className="border-b px-4 py-2 text-sm font-bold">Invite</h2>
        <InviteEmail
          inviterName="Varun"
          workspaceName="Hoops Studio"
          role="member"
          inviteUrl={`${site}/invite/preview-token`}
          expiresAtLabel="13 Dec 2026"
        />
      </section>
      <section className="overflow-hidden rounded-2xl bg-white shadow">
        <h2 className="border-b px-4 py-2 text-sm font-bold">Task assigned</h2>
        <TaskAssignedEmail
          assignerName="Varun"
          taskKey="VEGA-12"
          title="Shoot helmet unboxing reel"
          projectName="Product launch"
          clientName="Acme"
          type="reel"
          priority="high"
          dueLabel="Mon, 8 Dec"
          publishLabel={null}
          descriptionPreview="Capture the hero angles and pack a 30s cut for Reels."
          taskUrl={`${site}/home?task=VEGA-12`}
          settingsUrl={`${site}/profile`}
        />
      </section>
      <section className="overflow-hidden rounded-2xl bg-white shadow">
        <h2 className="border-b px-4 py-2 text-sm font-bold">Task digest</h2>
        <TaskAssignedDigestEmail
          assignerName="Varun"
          settingsUrl={`${site}/profile`}
          tasks={[
            {
              taskKey: "VEGA-12",
              title: "Shoot helmet unboxing reel",
              projectName: "Product launch",
              dueLabel: "Mon, 8 Dec",
              taskUrl: `${site}/home?task=VEGA-12`,
            },
            {
              taskKey: "VEGA-13",
              title: "Edit teaser cut",
              projectName: "Product launch",
              dueLabel: null,
              taskUrl: `${site}/home?task=VEGA-13`,
            },
          ]}
        />
      </section>
    </main>
  );
}
