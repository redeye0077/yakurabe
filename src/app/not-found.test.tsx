// @vitest-environment jsdom
import type { ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import NotFound, { metadata } from "@/app/not-found";

// MainShell は auth() を呼ぶ async の Server Component で、テストでは描画できないため、中身だけを出す部品に置き換える
vi.mock("@/components/common/main-shell", () => ({
    MainShell: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

describe("NotFound", () => {
    it("見出しと説明を表示する", () => {
        render(<NotFound />);

        expect(screen.getByRole("heading", { level: 1, name: "ページが見つかりません" })).toBeInTheDocument();
        expect(
            screen.getByText("お探しのページは削除されたか、URL が間違っている可能性があります。"),
        ).toBeInTheDocument();
    });

    it("トップとセッティング一覧へのリンクを表示する", () => {
        render(<NotFound />);

        expect(screen.getByRole("link", { name: "トップへ戻る" })).toHaveAttribute("href", "/");
        expect(screen.getByRole("link", { name: "セッティング一覧へ" })).toHaveAttribute("href", "/settings");
    });

    it("タブのタイトルを「ページが見つかりません | 矢比べ」にする", () => {
        expect(metadata.title).toBe("ページが見つかりません | 矢比べ");
    });
});
