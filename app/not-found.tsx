import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="bg-blobs grid min-h-dvh place-items-center p-6 text-center">
      <div className="max-w-md space-y-4">
        <div aria-hidden className="text-6xl">🔭</div>
        <h1 className="text-2xl font-extrabold tracking-tight">We looked everywhere…</h1>
        <p className="text-muted-foreground">That page doesn&apos;t exist (yet).</p>
        <Link href="/home" className={buttonVariants()}>
          Back to My Day
        </Link>
      </div>
    </div>
  );
}
