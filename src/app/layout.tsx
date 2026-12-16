import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { shipporiMincho, zenKakuGothicNew } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "矢比べ",
  description:
    "バレル・シャフト・フライトの組み合わせを記録し、他のプレイヤーと共有できるダーツセッティング共有アプリ",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={`${zenKakuGothicNew.variable} ${shipporiMincho.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
