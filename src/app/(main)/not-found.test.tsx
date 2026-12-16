// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import MainNotFound, { metadata } from "@/app/(main)/not-found";

// (main)/layout.tsx がすでにヘッダーを付けているため、ここで MainShell を使っていないことを確かめる
vi.mock("@/components/common/main-shell", () => ({
    MainShell: () => <div data-testid="main-shell" />,
}));

describe("MainNotFound", () => {
    it("見出しと説明を表示する", () => {
        render(<MainNotFound />);

        expect(screen.getByRole("heading", { level: 1, name: "ページが見つかりません" })).toBeInTheDocument();
        expect(
            screen.getByText("お探しのページは削除されたか、URL が間違っている可能性があります。"),
        ).toBeInTheDocument();
    });

    it("トップとセッティング一覧へのリンクを表示する", () => {
        render(<MainNotFound />);

        expect(screen.getByRole("link", { name: "トップへ戻る" })).toHaveAttribute("href", "/");
        expect(screen.getByRole("link", { name: "セッティング一覧へ" })).toHaveAttribute("href", "/settings");
    });

    it("MainShell で包まない(ヘッダーが2つにならない)", () => {
        render(<MainNotFound />);

        expect(screen.queryByTestId("main-shell")).not.toBeInTheDocument();
    });

    it("タブのタイトルを「ページが見つかりません | 矢比べ」にする", () => {
        expect(metadata.title).toBe("ページが見つかりません | 矢比べ");
    });
});
