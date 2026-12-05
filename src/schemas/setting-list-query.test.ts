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
        expect(parseSettingListQuery({ page: value })).toEqual({ page: 1, sort: "latest" });
    });

    it("配列(?page=2&page=3)は 1 にする", () => {
        expect(parseSettingListQuery({ page: ["2", "3"] })).toEqual({ page: 1, sort: "latest" });
    });

    it("未指定(undefined)は 1 にする", () => {
        expect(parseSettingListQuery({})).toEqual({ page: 1, sort: "latest" });
        expect(parseSettingListQuery({ page: undefined })).toEqual({ page: 1, sort: "latest" });
    });

    it('"2" は 2 にする', () => {
        expect(parseSettingListQuery({ page: "2" })).toEqual({ page: 2, sort: "latest" });
    });

    it("先頭の 0 は許して 10 進数として読む(\"01\" は 1、\"02\" は 2)", () => {
        expect(parseSettingListQuery({ page: "01" })).toEqual({ page: 1, sort: "latest" });
        expect(parseSettingListQuery({ page: "02" })).toEqual({ page: 2, sort: "latest" });
    });

    it("非常に大きい数字もパースは通す(最後のページへの補正は Service で行う)", () => {
        expect(parseSettingListQuery({ page: "999999" })).toEqual({ page: 999999, sort: "latest" });
    });

    it("安全な整数を超える桁数は Number.MAX_SAFE_INTEGER に丸める", () => {
        expect(parseSettingListQuery({ page: "99999999999999999999" })).toEqual({
            page: Number.MAX_SAFE_INTEGER,
            sort: "latest",
        });
    });

    it("page 以外のクエリは検索条件に含めない", () => {
        expect(parseSettingListQuery({ page: "3", other: "x" })).toEqual({ page: 3, sort: "latest" });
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

describe("parseSettingListQuery の price", () => {
    it.each(["0-10000", "10000-15000", "15000-20000", "20000-25000", "25000-"])("%s はそのまま返す", (value) => {
        expect(parseSettingListQuery({ price: value }).price).toBe(value);
    });

    it.each([
        ["空文字", ""],
        ["区切りに無い範囲", "10000-20000"],
        ["上限の「-」が無い", "25000"],
        ["数字以外", "abc"],
        ["前後の空白", " 0-10000 "],
        ["重量のキー", "18-19"],
    ])("%s(%j)は条件なしにする", (_, value) => {
        expect(parseSettingListQuery({ price: value }).price).toBeUndefined();
    });

    it("配列(?price=0-10000&price=25000-)は条件なしにする", () => {
        expect(parseSettingListQuery({ price: ["0-10000", "25000-"] }).price).toBeUndefined();
    });

    it("未指定(キーなし・undefined)は条件なしにする", () => {
        expect(parseSettingListQuery({}).price).toBeUndefined();
        expect(parseSettingListQuery({ price: undefined }).price).toBeUndefined();
    });
});

describe("parseSettingListQuery の weight", () => {
    it.each(["0-18", "18-19", "19-20", "20-"])("%s はそのまま返す", (value) => {
        expect(parseSettingListQuery({ weight: value }).weight).toBe(value);
    });

    it.each([
        ["空文字", ""],
        ["区切りに無い範囲", "18-20"],
        ["上限の「-」が無い", "20"],
        ["数字以外", "abc"],
        ["前後の空白", " 18-19 "],
        ["価格のキー", "0-10000"],
    ])("%s(%j)は条件なしにする", (_, value) => {
        expect(parseSettingListQuery({ weight: value }).weight).toBeUndefined();
    });

    it("配列(?weight=0-18&weight=20-)は条件なしにする", () => {
        expect(parseSettingListQuery({ weight: ["0-18", "20-"] }).weight).toBeUndefined();
    });

    it("未指定(キーなし・undefined)は条件なしにする", () => {
        expect(parseSettingListQuery({}).weight).toBeUndefined();
        expect(parseSettingListQuery({ weight: undefined }).weight).toBeUndefined();
    });
});

describe("parseSettingListQuery の maker", () => {
    it("メーカー名をそのまま返す(途中の空白は残す)", () => {
        expect(parseSettingListQuery({ maker: "TARGET" }).maker).toBe("TARGET");
        expect(parseSettingListQuery({ maker: "COSMO DARTS" }).maker).toBe("COSMO DARTS");
    });

    it.each([
        ["半角の空白", "  TARGET  "],
        ["全角の空白", "\u3000TARGET\u3000"],
        ["タブと改行", "\tTARGET\n"],
    ])("前後の%sを除く", (_, value) => {
        expect(parseSettingListQuery({ maker: value }).maker).toBe("TARGET");
    });

    it("登録されていないメーカーでも、条件なしにせずそのまま返す", () => {
        expect(parseSettingListQuery({ maker: "存在しないメーカー" }).maker).toBe("存在しないメーカー");
    });

    it.each([
        ["空文字", ""],
        ["半角の空白のみ", "  "],
        ["全角の空白のみ", "\u3000"],
    ])("%sは条件なしにする", (_, value) => {
        expect(parseSettingListQuery({ maker: value }).maker).toBeUndefined();
    });

    it("配列(?maker=a&maker=b)は条件なしにする", () => {
        expect(parseSettingListQuery({ maker: ["a", "b"] }).maker).toBeUndefined();
    });

    it("未指定(キーなし・undefined)は条件なしにする", () => {
        expect(parseSettingListQuery({}).maker).toBeUndefined();
        expect(parseSettingListQuery({ maker: undefined }).maker).toBeUndefined();
    });
});

describe("parseSettingListQuery の sort", () => {
    it.each(["latest", "popular"] as const)("%s はそのまま返す", (value) => {
        expect(parseSettingListQuery({ sort: value }).sort).toBe(value);
    });

    it.each(["", "newest", "POPULAR", " popular"])("決められた値以外(%j)は新着順にする", (value) => {
        expect(parseSettingListQuery({ sort: value }).sort).toBe("latest");
    });

    it("配列(?sort=popular&sort=latest)は新着順にする", () => {
        expect(parseSettingListQuery({ sort: ["popular", "latest"] }).sort).toBe("latest");
    });

    it("未指定(キーなし・undefined)は新着順にする", () => {
        expect(parseSettingListQuery({}).sort).toBe("latest");
        expect(parseSettingListQuery({ sort: undefined }).sort).toBe("latest");
    });
});

describe("parseSettingListQuery の組み合わせ", () => {
    const params = {
        page: "2",
        sort: "popular",
        q: "ストレート",
        level: "BEGINNER",
        price: "10000-15000",
        weight: "18-19",
        maker: "TARGET",
    };
    const parsed = { ...params, page: 2 };

    it("page・sort と5つの検索条件をまとめて返す", () => {
        expect(parseSettingListQuery(params)).toEqual(parsed);
    });

    it.each([
        ["page", "abc", 1],
        ["sort", "newest", "latest"],
        ["q", "", undefined],
        ["level", "EXPERT", undefined],
        ["price", "10000-20000", undefined],
        ["weight", "18-20", undefined],
        ["maker", "", undefined],
    ])("%s だけが不正(%j)でも、ほかの条件は残す", (key, invalid, fallback) => {
        const query = parseSettingListQuery({ ...params, [key]: invalid });
        expect(query).toEqual({ ...parsed, [key]: fallback });
    });
});
