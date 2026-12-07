import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AcceptInviteClient } from "@/components/auth/accept-invite-client";
import { Logo } from "@/components/shell/logo";

export const metadata: Metadata = { title: "Join workspace" };

export default function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<Shell token="" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <Shell token={token} />;
}

function Shell({ token }: { token: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-3xl bg-card p-8 shadow-xs">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo />
          <p className="mt-4 text-lg font-extrabold tracking-tight">Join your team on Hoops</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in with the invited email, then we&apos;ll add you to the workspace.
          </p>
        </div>
        <AcceptInviteClient token={token} />
        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link href="/login" className="font-semibold underline-offset-2 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
