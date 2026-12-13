import { z } from "zod";
import { settingLevelSchema } from "@/schemas/setting-level";
import { settingPriceRangeSchema, settingWeightRangeSchema } from "@/schemas/setting-search-range";

// /settings の1ページあたりの件数
export const SETTINGS_PAGE_SIZE = 12;

// /settings のパス。1ページ目へのリンクは page を付けずにここへ戻す
export const SETTINGS_LIST_PATH = "/settings";

// URL の searchParams の値(Next.js が渡す形)
export type SearchParamValue = string | string[] | undefined;
export type SearchParams = Record<string, SearchParamValue>;

/**
 * page の値。数字だけの文字列なら整数にし、それ以外(数字以外・小数・負の数・"1e3"・空文字・配列・未指定)は1にする。
 * 先頭の0は許して10進数として読む("01" は 1、"02" は 2)。
 * 1未満("0")も1にする。最後のページより大きい値はここでは補正せず、件数を知っている Service で補正する。
 * Number の安全な整数を超える桁数は Number.MAX_SAFE_INTEGER に丸める(Service の補正で最後のページになる)。
 * キーが無くても失敗しないよう optional にしている(Zod v4 の z.unknown() はキーの存在を求める)
 */
const pageSchema = z.unknown().optional().transform((value): number => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return 1;
  }
  const page = Number(value);
  if (!Number.isSafeInteger(page)) {
    return Number.MAX_SAFE_INTEGER;
  }
  return Math.max(page, 1);
});

// 自由な文字列の条件。前後の空白(全角を含む)を除く。空文字・空白のみ・配列・未指定は undefined(条件なし)にする
const trimmedTextSchema = z.string().trim().min(1).optional().catch(undefined);

/**
 * q(タイトルの検索語)の値。
 * 途中の空白は残す(単語に分けず、1つの文字列として部分一致で探す)。
 * 長さの上限は付けない。長すぎる語を条件なしにすると全件が出てしまうため、そのまま探して0件にする
 */
const qSchema = trimmedTextSchema;

// level(対象レベル)の値。決められた値以外(空文字・配列を含む)と未指定は undefined(条件なし)にする
const levelSchema = settingLevelSchema.optional().catch(undefined);

// price(合計価格)・weight(バレル重量)の値。区切りのキーのまま返し、範囲への変換は Repository で行う。
// 決められたキー以外(空文字・配列を含む)と未指定は undefined(条件なし)にする
const priceSchema = settingPriceRangeSchema.optional().catch(undefined);
const weightSchema = settingWeightRangeSchema.optional().catch(undefined);

// maker(バレルのメーカー)の値。DB にあるかはここでは確かめない(無いメーカーは0件になる)
const makerSchema = trimmedTextSchema;

// 一覧の並び順。latest は新着順(既定)、popular は人気順(お気に入りが多い順)
export const SETTING_LIST_SORTS = ["latest", "popular"] as const;

export type SettingListSort = (typeof SETTING_LIST_SORTS)[number];

// 並び順の表示名。一覧の並び順の切り替えに使う
export const SETTING_LIST_SORT_LABELS: Record<SettingListSort, string> = {
  latest: "新着順",
  popular: "人気順",
};

// 既定の並び順。URL には付けない(sort が無い URL は新着順)
export const DEFAULT_SETTING_LIST_SORT: SettingListSort = "latest";

// sort の値。決められた値以外(空文字・配列を含む)と未指定は既定の新着順にする
const sortSchema = z.enum(SETTING_LIST_SORTS).catch(DEFAULT_SETTING_LIST_SORT);

// 一覧の検索条件。page・sort 以外は、条件なしを undefined で表す
export const settingListQuerySchema = z.object({
  page: pageSchema,
  sort: sortSchema,
  q: qSchema,
  level: levelSchema,
  price: priceSchema,
  weight: weightSchema,
  maker: makerSchema,
});

export type SettingListQuery = z.infer<typeof settingListQuerySchema>;

// 一覧の検索条件から page と sort を除いたもの(絞り込みの条件だけ)。Service が受け取り、検索フォームも使う。
// price は区切りのキーのまま(合計価格の範囲に入る id への変換は Service が行う)
export type SettingListSearch = Omit<SettingListQuery, "page" | "sort">;

// searchParams から一覧の検索条件を取り出す。不正な値は既定値(page は 1、sort は新着順、ほかは条件なし)にするため、失敗しない
export function parseSettingListQuery(searchParams: SearchParams): SettingListQuery {
  return settingListQuerySchema.parse(searchParams);
}
