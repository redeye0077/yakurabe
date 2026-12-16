import type { ReactNode } from "react";
import { auth } from "@/lib/auth";
import { SiteHeader } from "@/components/common/site-header";

// ヘッダー付きページの外枠(ヘッダーと本文の <main>)。
// (main)/layout.tsx と、(main) の layout が適用されない app/not-found.tsx の両方で使う
export async function MainShell({ children }: { children: ReactNode }) {
  const session = await auth();

  return (
    <>
      <SiteHeader isLoggedIn={!!session?.user} />
      <main className="flex-1 bg-brand-ivory">{children}</main>
    </>
  );
}
