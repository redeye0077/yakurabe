import { describe, it, expect } from "vitest";
import { parseSettingListQuery } from "@/schemas/setting-list-query";

describe("parseSettingListQuery の page", () => {
    it.each([
        ["数字以外", "abc"],
        ["小数", "1.5"],
        ["負の数", "-1"],
        ["0", "0"],
        ["空文字", ""],
        ["指数表記", "1e3"],
        ["前後の空白", " 2 "],
    ])("%s(%j)は 1 にする", (_, value) => {
        expect(parseSettingListQuery({ page: value })).toEqual({ page: 1 });
    });

    it("配列(?page=2&page=3)は 1 にする", () => {
        expect(parseSettingListQuery({ page: ["2", "3"] })).toEqual({ page: 1 });
    });

    it("未指定(undefined)は 1 にする", () => {
        expect(parseSettingListQuery({})).toEqual({ page: 1 });
        expect(parseSettingListQuery({ page: undefined })).toEqual({ page: 1 });
    });

    it('"2" は 2 にする', () => {
        expect(parseSettingListQuery({ page: "2" })).toEqual({ page: 2 });
    });

    it("先頭の 0 は許して 10 進数として読む(\"01\" は 1、\"02\" は 2)", () => {
        expect(parseSettingListQuery({ page: "01" })).toEqual({ page: 1 });
        expect(parseSettingListQuery({ page: "02" })).toEqual({ page: 2 });
    });

    it("非常に大きい数字もパースは通す(最後のページへの補正は Service で行う)", () => {
        expect(parseSettingListQuery({ page: "999999" })).toEqual({ page: 999999 });
    });

    it("安全な整数を超える桁数は Number.MAX_SAFE_INTEGER に丸める", () => {
        expect(parseSettingListQuery({ page: "99999999999999999999" })).toEqual({
            page: Number.MAX_SAFE_INTEGER,
        });
    });

    it("page 以外のクエリは検索条件に含めない", () => {
        expect(parseSettingListQuery({ page: "3", other: "x" })).toEqual({ page: 3 });
    });
});

// 条件なしは undefined。toEqual は値が undefined のキーを無視するため、項目を取り出して直接確かめる
describe("parseSettingListQuery の q", () => {
    it("検索語をそのまま返す", () => {
        expect(parseSettingListQuery({ q: "ストレート" }).q).toBe("ストレート");
    });

    it.each([
        ["半角の空白", "  ストレート  "],
        ["全角の空白", "\u3000ストレート\u3000"],
        ["タブと改行", "\tストレート\n"],
    ])("前後の%sを除く", (_, value) => {
        expect(parseSettingListQuery({ q: value }).q).toBe("ストレート");
    });

    it("途中の空白は半角も全角も残す(単語に分けない)", () => {
        expect(parseSettingListQuery({ q: "ストレート 朝練" }).q).toBe("ストレート 朝練");
        expect(parseSettingListQuery({ q: "ストレート\u3000朝練" }).q).toBe("ストレート\u3000朝練");
    });

    it("タイトルの上限(50文字)より長くても、条件なしにせずそのまま返す", () => {
        const long = "あ".repeat(51);
        expect(parseSettingListQuery({ q: long }).q).toBe(long);
    });

    it.each([
        ["空文字", ""],
        ["半角の空白のみ", "  "],
        ["全角の空白のみ", "\u3000"],
    ])("%sは条件なしにする", (_, value) => {
        expect(parseSettingListQuery({ q: value }).q).toBeUndefined();
    });

    it("配列(?q=a&q=b)は条件なしにする", () => {
        expect(parseSettingListQuery({ q: ["a", "b"] }).q).toBeUndefined();
    });

    it("未指定(キーなし・undefined)は条件なしにする", () => {
        expect(parseSettingListQuery({}).q).toBeUndefined();
        expect(parseSettingListQuery({ q: undefined }).q).toBeUndefined();
    });
});

describe("parseSettingListQuery の level", () => {
    it.each(["BEGINNER", "INTERMEDIATE", "ADVANCED"])("%s はそのまま返す", (value) => {
        expect(parseSettingListQuery({ level: value }).level).toBe(value);
    });

    it.each([
        ["空文字", ""],
        ["小文字", "beginner"],
        ["決められた値以外", "EXPERT"],
        ["前後の空白", " BEGINNER "],
    ])("%s(%j)は条件なしにする", (_, value) => {
        expect(parseSettingListQuery({ level: value }).level).toBeUndefined();
    });

    it("配列(?level=BEGINNER&level=ADVANCED)は条件なしにする", () => {
        expect(parseSettingListQuery({ level: ["BEGINNER", "ADVANCED"] }).level).toBeUndefined();
    });

    it("未指定(キーなし・undefined)は条件なしにする", () => {
        expect(parseSettingListQuery({}).level).toBeUndefined();
        expect(parseSettingListQuery({ level: undefined }).level).toBeUndefined();
    });
});

describe("parseSettingListQuery の組み合わせ", () => {
    it("page・q・level をまとめて返す", () => {
        expect(parseSettingListQuery({ page: "2", q: "ストレート", level: "BEGINNER" })).toEqual({
            page: 2,
            q: "ストレート",
            level: "BEGINNER",
        });
    });

    it("1つが不正でも、ほかの条件は残す", () => {
        const invalidLevel = parseSettingListQuery({ page: "2", q: "ストレート", level: "EXPERT" });
        expect(invalidLevel.page).toBe(2);
        expect(invalidLevel.q).toBe("ストレート");
        expect(invalidLevel.level).toBeUndefined();

        const invalidQ = parseSettingListQuery({ page: "abc", q: "", level: "ADVANCED" });
        expect(invalidQ.page).toBe(1);
        expect(invalidQ.q).toBeUndefined();
        expect(invalidQ.level).toBe("ADVANCED");
    });
});
