import Link from "next/link";
import { SearchX } from "lucide-react";
import { StatusMessage } from "@/components/common/status-message";
import { buttonVariants } from "@/components/ui/button";

// app/not-found.tsx と (main)/not-found.tsx で共通の、ページが見つからないときの表示。
// 外枠(ヘッダーや <main>)は付けず中身だけを出すので、包むかどうかは呼ぶ側の not-found.tsx で決める
export function NotFoundStatus() {
  return (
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
  );
}
