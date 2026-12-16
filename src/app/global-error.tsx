"use client";

import "./globals.css";
import { ErrorStatus } from "@/components/common/error-status";
import { shipporiMincho, zenKakuGothicNew } from "@/lib/fonts";

type Props = {
  error: unknown;
  retry: () => void;
};

// ルートの layout.tsx(や template.tsx)でエラーが起きたときの画面。
// ルートの layout の代わりに文書全体を出すため、<html>・<body>・globals.css・フォントを自分で用意する。
// Client Component では metadata を export できないため、タブのタイトルは <title> で付ける
export default function GlobalError({ error, retry }: Props) {
  return (
    <html
      lang="ja"
      className={`${zenKakuGothicNew.variable} ${shipporiMincho.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <title>問題が発生しました | 矢比べ</title>
        <main className="flex-1 bg-brand-ivory">
          <ErrorStatus error={error} retry={retry} />
        </main>
      </body>
    </html>
  );
}
