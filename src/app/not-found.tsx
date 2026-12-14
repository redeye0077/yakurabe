import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { MainShell } from "@/components/common/main-shell";
import { StatusMessage } from "@/components/common/status-message";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "ページが見つかりません | 矢比べ",
};

// どのルートにも一致しない URL と、notFound()(例: 編集ページで対象が無い・他人の投稿)の両方で表示される。
// (main) の layout は適用されないため、MainShell でヘッダーを付ける
export default function NotFound() {
  return (
    <MainShell>
      <StatusMessage
        icon={SearchX}
        title="ページが見つかりません"
        description="お探しのページは削除されたか、URL が間違っている可能性があります。"
        actions={
          <>
            <Link href="/" className={buttonVariants()}>
              トップへ戻る
            </Link>
            <Link href="/settings" className={buttonVariants({ variant: "outline" })}>
              セッティング一覧へ
            </Link>
          </>
        }
      />
    </MainShell>
  );
}
