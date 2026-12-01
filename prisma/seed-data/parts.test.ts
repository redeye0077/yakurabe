import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { createBarrelSchema } from "@/schemas/barrel";
import { createShaftSchema } from "@/schemas/shaft";
import { createFlightSchema } from "@/schemas/flight";
import { createTipSchema } from "@/schemas/tip";
import { seedBarrels, seedFlights, seedShafts, seedTips } from "./parts";

// 1件ずつスキーマで検証する(price: 0 などの入れ忘れを Seed の実行前に見つけるため)。
// スキーマは余分な項目を捨てるので、id は付けたまま渡す。
// フライトのタイプと規格・長さのルールは Service(FlightService.upsert)にあり、ここでは確かめない(Seed の実行で確かめる)
function itPassesSchema(items: { id: string }[], schema: z.ZodType) {
  it.each(items)("$id: スキーマの検証を通る", (item) => {
    expect(schema.safeParse(item).error).toBeUndefined();
  });
}

describe("商品マスタの Seed データ", () => {
  it.each([
    ["バレル", seedBarrels],
    ["シャフト", seedShafts],
    ["フライト", seedFlights],
    ["チップ", seedTips],
  ] as const)("%s: 商品 id が重複しない", (_, items) => {
    const ids = items.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  describe("メーカー名の表記ゆれ(4種類をまとめて比べる)", () => {
    const makers = [...new Set([seedBarrels, seedShafts, seedFlights, seedTips].flat().map((p) => p.maker))];

    it("前後に空白が付いたメーカー名が無い", () => {
      expect(makers.filter((maker) => maker !== maker.trim())).toEqual([]);
    });

    // 検索のメーカーは完全一致で絞り込み、選択肢は表記ごとに並ぶため、同じメーカーは1つの表記にそろえる。
    // 全角・大文字小文字・空白と - . の違いだけの表記を見つける(TARGET JAPAN と TARGET のような別名は見つけられない)
    it("全角・大文字小文字・空白と - . の違いだけで、表記が分かれているメーカー名が無い", () => {
      const normalize = (maker: string) => maker.normalize("NFKC").toLowerCase().replace(/[\s.-]/g, "");
      const groups = new Map<string, string[]>();
      for (const maker of makers) {
        const key = normalize(maker);
        groups.set(key, [...(groups.get(key) ?? []), maker]);
      }

      const conflicts = [...groups.values()].filter((spellings) => spellings.length > 1);
      expect(conflicts).toEqual([]);
    });
  });

  describe("バレル", () => itPassesSchema(seedBarrels, createBarrelSchema));
  describe("シャフト", () => itPassesSchema(seedShafts, createShaftSchema));
  describe("フライト", () => itPassesSchema(seedFlights, createFlightSchema));
  describe("チップ", () => itPassesSchema(seedTips, createTipSchema));
});
