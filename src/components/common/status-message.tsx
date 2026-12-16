import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  // 「再試行」「トップへ戻る」などのボタン・リンク。画面ごとに中身が違うため呼び出し側で組み立てる
  actions?: ReactNode;
};

// 404・エラー画面で共通の、アイコン・見出し・説明・ボタン類を中央に並べる部品。
// hooks を使わないため、Server Component(not-found)からも Client Component(error)からも使える
export function StatusMessage({
  icon: Icon,
  title,
  description,
  actions,
}: Props) {
  return (
    <section className="px-6 py-16 md:px-12 md:py-24">
      <div className="mx-auto flex max-w-[480px] flex-col items-center gap-6 text-center text-brand-ink">
        <Icon className="size-10 text-brand-brass" aria-hidden />
        <div className="flex flex-col gap-3">
          <h1 className="font-heading text-2xl font-semibold lg:text-[28px]">
            {title}
          </h1>
          <div className="text-sm leading-[1.9] text-brand-muted">
            {description}
          </div>
        </div>
        {actions && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {actions}
          </div>
        )}
      </div>
    </section>
  );
}
