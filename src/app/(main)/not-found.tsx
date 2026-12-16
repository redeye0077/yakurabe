import type { Metadata } from "next";
import { NotFoundStatus } from "@/components/common/not-found-status";

export const metadata: Metadata = {
  title: "ページが見つかりません | 矢比べ",
};

// (main) 配下のページで notFound() を呼んだとき(例: 編集ページで対象が無い・他人の投稿)に表示される。
// (main)/layout.tsx の内側に出てヘッダーと <main> はすでにあるため、MainShell で包まない
// (包むとヘッダーが2つになる)
export default function MainNotFound() {
  return <NotFoundStatus />;
}
