import type { Metadata } from "next";
import { MainShell } from "@/components/common/main-shell";
import { NotFoundStatus } from "@/components/common/not-found-status";

export const metadata: Metadata = {
  title: "ページが見つかりません | 矢比べ",
};

// どのルートにも一致しない URL で表示される。
// (main) の layout は適用されないため、MainShell でヘッダーを付ける。
// (main) 配下で notFound() を呼んだとき(例: 編集ページで対象が無い・他人の投稿)は (main)/not-found.tsx が表示される
export default function NotFound() {
  return (
    <MainShell>
      <NotFoundStatus />
    </MainShell>
  );
}
