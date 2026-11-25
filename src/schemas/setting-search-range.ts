import { z } from "zod";

// 検索フォーム(Client Component)からも使うため、Prismaに依存させない

// 検索条件の区切り1つ分。URL の値(キー)は「下限-上限」で、上限が無ければ「下限-」にする
export type FilterRange = {
  // 画面に表示する名前
  label: string;
  // 下限(この値を含む)
  min: number;
  // 上限(この値を含まない)。上限が無ければ null
  max: number | null;
};

// 価格(合計価格・円)の区切りのキー。画面にはこの順で並べる
export const SETTING_PRICE_RANGE_KEYS = [
  "0-10000",
  "10000-15000",
  "15000-20000",
  "20000-25000",
  "25000-",
] as const;

export const settingPriceRangeSchema = z.enum(SETTING_PRICE_RANGE_KEYS);

export type SettingPriceRangeKey = z.infer<typeof settingPriceRangeSchema>;

// Record にしているので、SETTING_PRICE_RANGE_KEYS に値を増やすとここが型エラーになり、区切りの漏れに気づける
export const SETTING_PRICE_RANGES: Record<SettingPriceRangeKey, FilterRange> = {
  "0-10000": { label: "1万円未満", min: 0, max: 10000 },
  "10000-15000": { label: "1万〜1.5万円", min: 10000, max: 15000 },
  "15000-20000": { label: "1.5万〜2万円", min: 15000, max: 20000 },
  "20000-25000": { label: "2万〜2.5万円", min: 20000, max: 25000 },
  "25000-": { label: "2.5万円以上", min: 25000, max: null },
};

// 重量(バレル重量・g)の区切りのキー。画面にはこの順で並べる
export const SETTING_WEIGHT_RANGE_KEYS = ["0-18", "18-19", "19-20", "20-"] as const;

export const settingWeightRangeSchema = z.enum(SETTING_WEIGHT_RANGE_KEYS);

export type SettingWeightRangeKey = z.infer<typeof settingWeightRangeSchema>;

// 価格と同じく Record にして、区切りの漏れを型エラーにする
export const SETTING_WEIGHT_RANGES: Record<SettingWeightRangeKey, FilterRange> = {
  "0-18": { label: "18g未満", min: 0, max: 18 },
  "18-19": { label: "18g台", min: 18, max: 19 },
  "19-20": { label: "19g台", min: 19, max: 20 },
  "20-": { label: "20g以上", min: 20, max: null },
};
