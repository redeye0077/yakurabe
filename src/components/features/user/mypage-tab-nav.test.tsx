// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MypageTabNav } from "@/components/features/user/mypage-tab-nav";

describe("MypageTabNav", () => {
    it("「自分の投稿」「お気に入り」の順に並べ、自分の投稿は tab を付けない", () => {
        render(<MypageTabNav current="posts" />);

        const nav = screen.getByRole("navigation", { name: "マイページのタブ" });
        const links = within(nav).getAllByRole("link");
        expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
            ["自分の投稿", "/mypage"],
            ["お気に入り", "/mypage?tab=favorites"],
        ]);
    });

    it("選択中のタブにだけ aria-current=\"page\" を付ける", () => {
        render(<MypageTabNav current="favorites" />);

        expect(screen.getByRole("link", { name: "お気に入り" })).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("link", { name: "自分の投稿" })).not.toHaveAttribute("aria-current");
    });
});
