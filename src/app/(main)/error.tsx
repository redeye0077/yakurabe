"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { StatusMessage } from "@/components/common/status-message";
import { Button, buttonVariants } from "@/components/ui/button";

type Props = {
  error: unknown;
  // エラーになったセグメントを取得し直して描画し直す(reset は取得し直さないため retry を使う)
  retry: () => void;
};

// サーバー側のエラーに付く digest(サーバーのログと照らし合わせるための ID)を取り出す
function getDigest(error: unknown): string | undefined {
  if (error instanceof Error && "digest" in error && typeof error.digest === "string") {
    return error.digest;
  }
  return undefined;
}

// (main) 配下のページで予期しないエラーが起きたときの画面。
// (main)/layout.tsx の内側に表示されるため、ヘッダーはそのまま残る(MainShell で包まない)。
// error.message は内部の情報を含みうるため画面に出さず、digest があるときだけエラーIDとして出す
export default function MainError({ error, retry }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = getDigest(error);

  return (
    <StatusMessage
      icon={TriangleAlert}
      title="問題が発生しました"
      description={
        <>
          <p>時間をおいて、もう一度お試しください。</p>
          {digest && <p className="mt-2 text-xs">エラーID: {digest}</p>}
        </>
      }
      actions={
        <>
          <Button onClick={() => retry()}>再試行</Button>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            トップへ戻る
          </Link>
        </>
      }
    />
  );
}
