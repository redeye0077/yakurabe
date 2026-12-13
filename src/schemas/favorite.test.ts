import { describe, it, expect } from "vitest";
import { setFavoriteSchema } from "@/schemas/favorite";

describe("setFavoriteSchema", () => {
    it("settingId の前後の空白を除き、favorited はそのまま通す", () => {
        expect(setFavoriteSchema.parse({ settingId: " setting-1 ", favorited: true })).toEqual({
            settingId: "setting-1",
            favorited: true,
        });
        expect(setFavoriteSchema.parse({ settingId: "setting-1", favorited: false })).toEqual({
            settingId: "setting-1",
            favorited: false,
        });
    });

    it.each([
        ["空文字", ""],
        ["空白だけ", "  "],
        ["文字列でない", 1],
        ["未指定", undefined],
    ])("settingId が%sなら失敗する", (_label, settingId) => {
        const result = setFavoriteSchema.safeParse({ settingId, favorited: true });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.message).toBe("お気に入りにするセッティングが正しくありません");
    });

    it.each([
        ["文字列", "true"],
        ["未指定", undefined],
    ])("favorited が%sなら失敗する", (_label, favorited) => {
        const result = setFavoriteSchema.safeParse({ settingId: "setting-1", favorited });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.message).toBe("お気に入りの操作が正しくありません");
    });
});
