"use client";

import { ErrorStatus } from "@/components/common/error-status";

type Props = {
  error: unknown;
  retry: () => void;
};

// (main) 配下のページで予期しないエラーが起きたときの画面。
// (main)/layout.tsx の内側に表示されるため、ヘッダーと <main> はそのまま残る(ここでは包まない)
export default function MainError({ error, retry }: Props) {
  return <ErrorStatus error={error} retry={retry} />;
}
