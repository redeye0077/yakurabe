"use client";

import { ErrorStatus } from "@/components/common/error-status";

type Props = {
  error: unknown;
  retry: () => void;
};

// (main) の外(ログイン・新規登録・メール認証のページ)で予期しないエラーが起きたときの画面。
// (main) 配下のエラーは (main)/error.tsx が受け持つ。これらのページにはヘッダーが無いため MainShell では包まず、
// 背景を (main) の <main> とそろえるため、ここで <main> だけを付ける
export default function RootError({ error, retry }: Props) {
  return (
    <main className="flex-1 bg-brand-ivory">
      <ErrorStatus error={error} retry={retry} />
    </main>
  );
}
