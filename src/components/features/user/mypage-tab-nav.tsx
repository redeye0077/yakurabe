import { Fragment } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  buildMypageTabHref,
  MYPAGE_TAB_LABELS,
  MYPAGE_TABS,
  type MypageTab,
} from "@/schemas/mypage-query";

type MypageTabNavProps = {
  // 今のタブ
  current: MypageTab;
  className?: string;
};

// 一覧の並び順の切り替え(SettingSortNav)と同じ見た目にそろえる
const linkClassName = "text-[14px] text-brand-muted underline-offset-4 hover:text-brand-ink hover:underline";
const currentClassName = "text-[14px] font-semibold text-brand-ink underline underline-offset-4";

/**
 * マイページのタブの切り替え(「自分の投稿 | お気に入り」)。選択中のタブには aria-current="page" を付けて見た目も変える
 */
export function MypageTabNav({ current, className }: MypageTabNavProps) {
  return (
    <nav aria-label="マイページのタブ" className={cn("flex items-center gap-2", className)}>
      {MYPAGE_TABS.map((tab, index) => (
        <Fragment key={tab}>
          {index > 0 && (
            <span aria-hidden="true" className="text-[14px] text-brand-border">
              |
            </span>
          )}
          {tab === current ? (
            <Link href={buildMypageTabHref(tab)} aria-current="page" className={currentClassName}>
              {MYPAGE_TAB_LABELS[tab]}
            </Link>
          ) : (
            <Link href={buildMypageTabHref(tab)} className={linkClassName}>
              {MYPAGE_TAB_LABELS[tab]}
            </Link>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
