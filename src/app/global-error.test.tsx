// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GlobalError from "@/app/global-error";

// next/font はビルド時に Next.js が処理するもので、テストでは動かないため、変数名だけを返すものに置き換える
vi.mock("@/lib/fonts", () => ({
    zenKakuGothicNew: { variable: "font-zen-kaku-variable" },
    shipporiMincho: { variable: "font-shippori-variable" },
}));

afterEach(() => {
    vi.restoreAllMocks();
});

// 文書の形(<html> の属性や <title>)は、文字列にして確かめる
function toMarkup(error: unknown = new Error("DB に接続できません")) {
    return renderToStaticMarkup(<GlobalError error={error} retry={vi.fn()} />);
}

// ボタンを押す確認は testing-library で描画する。<html> を div の中に描くため出る入れ子の警告と、
// ErrorStatus がエラーをコンソールに出す処理は、テストの出力を汚さないよう止める
function renderGlobalError(error: unknown = new Error("DB に接続できません")) {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    render(<GlobalError error={error} retry={retry} />);
    return { retry };
}

describe("GlobalError の文書の形", () => {
    it("<html lang=\"ja\"> にし、フォントの変数のクラスを付ける", () => {
        const markup = toMarkup();

        expect(markup).toMatch(
            /^<html lang="ja" class="font-zen-kaku-variable font-shippori-variable h-full antialiased">/,
        );
        expect(markup).toContain('<body class="min-h-full flex flex-col">');
    });

    it("タブのタイトルを「問題が発生しました | 矢比べ」にする", () => {
        expect(toMarkup()).toContain("<title>問題が発生しました | 矢比べ</title>");
    });

    it("本文を <main> で包む", () => {
        expect(toMarkup()).toContain('<main class="flex-1 bg-brand-ivory">');
    });

    it("error.message は出さない", () => {
        expect(toMarkup()).not.toContain("DB に接続できません");
    });
});

describe("GlobalError の表示と操作", () => {
    it("見出しと「再試行」「トップへ戻る」を表示する", () => {
        renderGlobalError();

        expect(screen.getByRole("heading", { level: 1, name: "問題が発生しました" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "再試行" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "トップへ戻る" })).toHaveAttribute("href", "/");
    });

    it("「再試行」を押すと retry を呼ぶ", async () => {
        const user = userEvent.setup();
        const { retry } = renderGlobalError();

        await user.click(screen.getByRole("button", { name: "再試行" }));

        expect(retry).toHaveBeenCalledTimes(1);
    });

    it("digest があるときだけエラーIDを表示する", () => {
        renderGlobalError(Object.assign(new Error("DB に接続できません"), { digest: "abc123" }));

        expect(screen.getByText("エラーID: abc123")).toBeInTheDocument();
    });

    it("digest が無いときはエラーIDを表示しない", () => {
        renderGlobalError();

        expect(screen.queryByText(/エラーID/)).not.toBeInTheDocument();
    });
});
