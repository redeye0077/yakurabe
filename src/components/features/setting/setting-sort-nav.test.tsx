// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { SettingSortNav } from "@/components/features/setting/setting-sort-nav";

const hrefs = { latest: "/settings?level=BEGINNER", popular: "/settings?level=BEGINNER&sort=popular" };

describe("SettingSortNav", () => {
    it("「新着順」「人気順」の順に、渡されたリンク先で並べる", () => {
        render(<SettingSortNav current="latest" hrefs={hrefs} />);

        const nav = screen.getByRole("navigation", { name: "並び順" });
        const links = within(nav).getAllByRole("link");
        expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
            ["新着順", "/settings?level=BEGINNER"],
            ["人気順", "/settings?level=BEGINNER&sort=popular"],
        ]);
    });

    it("選択中の並び順にだけ aria-current=\"page\" を付ける", () => {
        render(<SettingSortNav current="popular" hrefs={hrefs} />);

        expect(screen.getByRole("link", { name: "人気順" })).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("link", { name: "新着順" })).not.toHaveAttribute("aria-current");
    });
});
