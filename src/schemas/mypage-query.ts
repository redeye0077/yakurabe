import { z } from "zod";
import type { SearchParams } from "@/schemas/setting-list-query";

// マイページのパス。既定のタブ(自分の投稿)へのリンクは tab を付けずにここへ戻す
export const MYPAGE_PATH = "/mypage";

// マイページのタブ。posts は自分の投稿(既定)、favorites はお気に入り
export const MYPAGE_TABS = ["posts", "favorites"] as const;

export type MypageTab = (typeof MYPAGE_TABS)[number];

// タブの表示名。マイページのタブの切り替えと、タブの中身の見出し(sr-only)に使う
export const MYPAGE_TAB_LABELS: Record<MypageTab, string> = {
  posts: "自分の投稿",
  favorites: "お気に入り",
};

// 既定のタブ。URL には付けない(tab が無い URL は自分の投稿)
export const DEFAULT_MYPAGE_TAB: MypageTab = "posts";

// tab の値。決められた値以外(空文字・配列を含む)と未指定は既定の自分の投稿にする
const tabSchema = z.enum(MYPAGE_TABS).catch(DEFAULT_MYPAGE_TAB);

export const mypageQuerySchema = z.object({
  tab: tabSchema,
});

export type MypageQuery = z.infer<typeof mypageQuerySchema>;

// searchParams からマイページのタブを取り出す。不正な値は既定のタブにするため、失敗しない
export function parseMypageQuery(searchParams: SearchParams): MypageQuery {
  return mypageQuerySchema.parse(searchParams);
}

// タブのリンク先。既定のタブは tab を付けない
export function buildMypageTabHref(tab: MypageTab): string {
  return tab === DEFAULT_MYPAGE_TAB ? MYPAGE_PATH : `${MYPAGE_PATH}?tab=${tab}`;
}
