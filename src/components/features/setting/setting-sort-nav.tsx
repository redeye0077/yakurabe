import { Fragment } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  SETTING_LIST_SORTS,
  SETTING_LIST_SORT_LABELS,
  type SettingListSort,
} from "@/schemas/setting-list-query";

type SettingSortNavProps = {
  // 今の並び順
  current: SettingListSort;
  // 並び順ごとのリンク先。今の検索条件を引き継いだ URL を呼び出し側で組み立てて渡す
  hrefs: Record<SettingListSort, string>;
  className?: string;
};

const linkClassName = "text-[14px] text-brand-muted underline-offset-4 hover:text-brand-ink hover:underline";
const currentClassName = "text-[14px] font-semibold text-brand-ink underline underline-offset-4";

/**
 * 一覧の並び順の切り替え(「新着順 | 人気順」)。選択中の並び順には aria-current="page" を付けて見た目も変える
 */
export function SettingSortNav({ current, hrefs, className }: SettingSortNavProps) {
  return (
    <nav aria-label="並び順" className={cn("flex items-center gap-2", className)}>
      {SETTING_LIST_SORTS.map((sort, index) => (
        <Fragment key={sort}>
          {index > 0 && (
            <span aria-hidden="true" className="text-[14px] text-brand-border">
              |
            </span>
          )}
          {sort === current ? (
            <Link href={hrefs[sort]} aria-current="page" className={currentClassName}>
              {SETTING_LIST_SORT_LABELS[sort]}
            </Link>
          ) : (
            <Link href={hrefs[sort]} className={linkClassName}>
              {SETTING_LIST_SORT_LABELS[sort]}
            </Link>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
