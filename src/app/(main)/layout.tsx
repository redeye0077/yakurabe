import { MainShell } from "@/components/common/main-shell";

// ヘッダー付きページ共通のレイアウト(ログイン・登録画面はこのグループに含めない)
export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MainShell>{children}</MainShell>;
}
