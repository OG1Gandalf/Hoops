"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getBrowserSupabase } from "@/lib/supabase/browser";

export function AcceptInviteClient({ token }: { token: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "need_login" | "ok" | "error">("checking");
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!token) {
        setStatus("error");
        setMessage("This invite link is incomplete.");
        return;
      }
      const supabase = getBrowserSupabase();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (!cancelled) {
          setStatus("need_login");
          setMessage("Sign in with the email this invite was sent to, then open this link again.");
        }
        return;
      }

      const { data, error } = await supabase.rpc("accept_workspace_invite", { p_token: token });
      if (cancelled) return;
      if (error) {
        setStatus("error");
        setMessage(error.message);
        return;
      }
      const payload = data as { ok?: boolean; error?: string; invited_email?: string } | null;
      if (!payload?.ok) {
        setStatus("error");
        if (payload?.error === "email_mismatch" && payload.invited_email) {
          const masked = maskEmail(payload.invited_email);
          setMessage(`This invite was sent to ${masked}. Please sign in with that account.`);
        } else if (payload?.error === "expired") {
          setMessage("This invite link expired. Ask an owner to send a new one.");
        } else if (payload?.error === "revoked" || payload?.error === "used") {
          setMessage("This invite is no longer valid.");
        } else {
          setMessage("Couldn't accept this invite.");
        }
        return;
      }

      setStatus("ok");
      setMessage("You're in! Taking you to Hoops…");
      router.replace("/home");
    })().catch((error: unknown) => {
      if (!cancelled) {
        setStatus("error");
        setMessage(error instanceof Error ? error.message : "Something went wrong");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [token, router]);

  return (
    <div className="space-y-3 text-center text-sm">
      {status === "checking" ? <p className="text-muted-foreground">Checking invite…</p> : null}
      {status === "need_login" ? (
        <>
          <p className="rounded-xl bg-muted/60 px-3 py-2 text-muted-foreground">{message}</p>
          <Button
            className="w-full rounded-xl"
            onClick={() => router.push(`/login?next=${encodeURIComponent(`/invite/${token}`)}`)}
          >
            Continue to sign in
          </Button>
        </>
      ) : null}
      {status === "error" ? (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 font-semibold text-destructive">
          {message}
        </p>
      ) : null}
      {status === "ok" ? (
        <p className="rounded-xl bg-emerald-500/10 px-3 py-2 font-semibold text-emerald-700 dark:text-emerald-300">
          {message}
        </p>
      ) : null}
      <Link href="/login" className="block text-xs font-semibold text-muted-foreground underline-offset-2 hover:underline">
        Back to login
      </Link>
    </div>
  );
}

function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!user || !domain) return email;
  const head = user.slice(0, 1);
  return `${head}***@${domain}`;
}
