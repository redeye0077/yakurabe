import { Shippori_Mincho, Zen_Kaku_Gothic_New } from "next/font/google";

// ルートの layout.tsx と global-error.tsx の両方で使うため、フォントの定義をここにまとめる
// (global-error はルートの layout の代わりに文書全体を出すので、フォントを自分で読み込む必要がある)

// 本文・UI用(ゴシック)。可変フォントではないため weight の指定が必須
export const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  variable: "--font-zen-kaku",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
});

// 見出し用(明朝)
export const shipporiMincho = Shippori_Mincho({
  variable: "--font-shippori",
  weight: ["500", "600"],
  subsets: ["latin"],
  display: "swap",
});
