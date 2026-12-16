// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RootError from "@/app/error";

afterEach(() => {
    vi.restoreAllMocks();
});

function renderError(error: unknown = new Error("DB に接続できません")) {
    // エラーをコンソールに出す処理があるため、テストの出力を汚さないよう止める
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    render(<RootError error={error} retry={retry} />);
    return { retry, consoleError };
}

describe("RootError", () => {
    it("見出しと説明を表示し、error.message は画面に出さない", () => {
        renderError();

        expect(screen.getByRole("heading", { level: 1, name: "問題が発生しました" })).toBeInTheDocument();
        expect(screen.getByText("時間をおいて、もう一度お試しください。")).toBeInTheDocument();
        expect(screen.queryByText(/DB に接続できません/)).not.toBeInTheDocument();
    });

    it("digest があるときだけエラーIDを表示する", () => {
        renderError(Object.assign(new Error("DB に接続できません"), { digest: "abc123" }));

        expect(screen.getByText("エラーID: abc123")).toBeInTheDocument();
    });

    it("digest が無いときはエラーIDを表示しない", () => {
        renderError();

        expect(screen.queryByText(/エラーID/)).not.toBeInTheDocument();
    });

    it("Error でない値が渡されたときもエラーIDを表示しない", () => {
        renderError({ digest: "abc123" });

        expect(screen.queryByText(/エラーID/)).not.toBeInTheDocument();
    });

    it("「再試行」を押すと retry を呼ぶ", async () => {
        const user = userEvent.setup();
        const { retry } = renderError();

        await user.click(screen.getByRole("button", { name: "再試行" }));

        expect(retry).toHaveBeenCalledTimes(1);
    });

    it("トップへのリンクを表示する", () => {
        renderError();

        expect(screen.getByRole("link", { name: "トップへ戻る" })).toHaveAttribute("href", "/");
    });

    it("エラーをコンソールに出す", () => {
        const error = new Error("DB に接続できません");
        const { consoleError } = renderError(error);

        expect(consoleError).toHaveBeenCalledWith(error);
    });
});

describe("RootError のレイアウト", () => {
    it("ヘッダーを付けず、本文を <main> で包む", () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        render(<RootError error={new Error("x")} retry={vi.fn()} />);

        expect(screen.getByRole("main")).toBeInTheDocument();
        expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    });
});
