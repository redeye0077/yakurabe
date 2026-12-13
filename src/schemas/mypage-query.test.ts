import { describe, it, expect } from "vitest";
import { buildMypageTabHref, parseMypageQuery } from "@/schemas/mypage-query";

describe("parseMypageQuery", () => {
    it.each([
        ["posts", "posts"],
        ["favorites", "favorites"],
    ] as const)("tab=%s ならそのタブにする", (value, expected) => {
        expect(parseMypageQuery({ tab: value })).toEqual({ tab: expected });
    });

    it.each([
        ["未指定", undefined],
        ["空文字", ""],
        ["決められた値以外", "settings"],
        ["大文字", "FAVORITES"],
        ["配列", ["favorites", "posts"]],
    ])("%s なら自分の投稿にする", (_label, value) => {
        expect(parseMypageQuery({ tab: value })).toEqual({ tab: "posts" });
    });

    it("tab のキーが無くても自分の投稿にする", () => {
        expect(parseMypageQuery({})).toEqual({ tab: "posts" });
    });
});

describe("buildMypageTabHref", () => {
    it("自分の投稿は tab を付けず、お気に入りは tab=favorites を付ける", () => {
        expect(buildMypageTabHref("posts")).toBe("/mypage");
        expect(buildMypageTabHref("favorites")).toBe("/mypage?tab=favorites");
    });
});
