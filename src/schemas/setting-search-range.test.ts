import { describe, it, expect } from "vitest";
import {
    SETTING_PRICE_RANGE_KEYS,
    SETTING_PRICE_RANGES,
    SETTING_WEIGHT_RANGE_KEYS,
    SETTING_WEIGHT_RANGES,
    type FilterRange,
} from "@/schemas/setting-search-range";

type KeyedRange = FilterRange & { key: string };

// キーの並び順(画面に出す順)で、キーと区切りを並べる
const priceRanges: KeyedRange[] = SETTING_PRICE_RANGE_KEYS.map((key) => ({ key, ...SETTING_PRICE_RANGES[key] }));
const weightRanges: KeyedRange[] = SETTING_WEIGHT_RANGE_KEYS.map((key) => ({ key, ...SETTING_WEIGHT_RANGES[key] }));

// 画面に出る文言と範囲なので、定数から期待値を作らずに直接書いて比べる(変えたらここで気づける)
describe("区切りの一覧", () => {
    it("価格のキー・表示名・下限・上限を、画面に出す順に並べる", () => {
        expect(priceRanges).toEqual([
            { key: "0-10000", label: "1万円未満", min: 0, max: 10000 },
            { key: "10000-15000", label: "1万〜1.5万円", min: 10000, max: 15000 },
            { key: "15000-20000", label: "1.5万〜2万円", min: 15000, max: 20000 },
            { key: "20000-25000", label: "2万〜2.5万円", min: 20000, max: 25000 },
            { key: "25000-", label: "2.5万円以上", min: 25000, max: null },
        ]);
    });

    it("重量のキー・表示名・下限・上限を、画面に出す順に並べる", () => {
        expect(weightRanges).toEqual([
            { key: "0-18", label: "18g未満", min: 0, max: 18 },
            { key: "18-19", label: "18g台", min: 18, max: 19 },
            { key: "19-20", label: "19g台", min: 19, max: 20 },
            { key: "20-", label: "20g以上", min: 20, max: null },
        ]);
    });
});

// 区切りを変えるときに、上の期待値と定数を一緒に書き間違えても気づけるようにする
describe.each([
    ["価格", priceRanges],
    ["重量", weightRanges],
])("%sの区切りの決まり", (_, ranges) => {
    it("最初の下限は 0", () => {
        expect(ranges[0].min).toBe(0);
    });

    it("隣り合う区切りに隙間も重なりも無い(前の上限 = 次の下限)", () => {
        const maxes = ranges.slice(0, -1).map((range) => range.max);
        const nextMins = ranges.slice(1).map((range) => range.min);
        expect(maxes).toEqual(nextMins);
    });

    it("上限が無いのは最後だけ", () => {
        expect(ranges.map((range) => range.max === null)).toEqual(
            ranges.map((_range, index) => index === ranges.length - 1),
        );
    });

    it.each(ranges)("$key は下限が上限より小さい(上限が無ければ問わない)", ({ min, max }) => {
        expect(min).toBeLessThan(max ?? Infinity);
    });

    it.each(ranges)("$key はキーと下限・上限の表記が一致する", ({ key, min, max }) => {
        expect(key).toBe(`${min}-${max ?? ""}`);
    });
});
