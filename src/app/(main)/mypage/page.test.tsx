// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import MyPage from "@/app/(main)/mypage/page";
import { SettingService } from "@/server/services/setting.service";
import type { SettingListItemDto, SettingListPageItemDto } from "@/server/dto/setting.dto";

const { mockedAuth } = vi.hoisted(() => ({
    mockedAuth: vi.fn<() => Promise<{ user?: { id?: string } } | null>>(),
}));

vi.mock("@/lib/auth", () => ({
    auth: mockedAuth,
}));

vi.mock("next/server", () => ({
    connection: vi.fn(() => Promise.resolve()),
}));

vi.mock("next/navigation", () => ({
    redirect: vi.fn(),
}));

vi.mock("@/app/(main)/mypage/actions", () => ({
    deleteSettingAction: vi.fn(),
}));

vi.mock("@/app/(main)/settings/actions", () => ({
    setFavoriteAction: vi.fn(),
}));

vi.mock("@/server/services/setting.service", () => ({
    SettingService: { listByUser: vi.fn(), listFavorites: vi.fn() },
}));

function makeSetting(id: string, title: string): SettingListItemDto {
    return {
        id,
        title,
        level: null,
        imageUrl: null,
        barrelName: "テストバレル",
        shaftName: "テストシャフト",
        flightName: "テストフライト",
        tipName: "テストチップ",
        barrelWeight: 18,
        totalPrice: 19950,
        userName: "テストユーザー",
        createdAt: "2026-10-28T00:00:00.000Z",
        favoriteCount: 0,
    };
}

function makeFavorite(id: string, title: string, favoriteCount: number): SettingListPageItemDto {
    return { ...makeSetting(id, title), favoriteCount, favorited: true, isOwn: false };
}

function renderMyPage(searchParams: Record<string, string | string[] | undefined> = {}) {
    return MyPage({ searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.clearAllMocks();
    mockedAuth.mockResolvedValue({ user: { id: "user-1" } });
});

describe("MyPage", () => {
    it("各カードに、そのセッティングの編集ページへのリンクと削除ボタンを表示する", async () => {
        vi.mocked(SettingService.listByUser).mockResolvedValue([
            makeSetting("setting-1", "セッティング1"),
            makeSetting("setting-2", "セッティング2"),
        ]);

        render(await renderMyPage());

        expect(SettingService.listByUser).toHaveBeenCalledWith({ userId: "user-1" });
        expect(SettingService.listFavorites).not.toHaveBeenCalled();
        const cards = screen.getAllByRole("article");
        expect(cards).toHaveLength(2);
        cards.forEach((card, index) => {
            const id = `setting-${index + 1}`;
            expect(within(card).getByRole("heading", { name: `セッティング${index + 1}` })).toBeInTheDocument();
            expect(within(card).getByRole("link", { name: "編集" }).getAttribute("href")).toBe(
                `/settings/${id}/edit`
            );
            expect(within(card).getByRole("button", { name: "削除" })).toBeInTheDocument();
        });
    });

    it.each([
        ["未指定", undefined],
        ["不正な値", "unknown"],
    ])("tab が%sなら自分の投稿のタブを選択中にする", async (_label, tab) => {
        vi.mocked(SettingService.listByUser).mockResolvedValue([]);

        render(await renderMyPage({ tab }));

        expect(screen.getByRole("link", { name: "自分の投稿" })).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("heading", { level: 2, name: "自分の投稿" })).toBeInTheDocument();
        expect(screen.getByText("まだ投稿がありません")).toBeInTheDocument();
    });

    it("tab=favorites なら、お気に入りをハートだけ付けて表示し、編集・削除は出さない", async () => {
        vi.mocked(SettingService.listFavorites).mockResolvedValue([
            makeFavorite("setting-1", "セッティング1", 3),
            makeFavorite("setting-2", "セッティング2", 1),
        ]);

        render(await renderMyPage({ tab: "favorites" }));

        expect(SettingService.listFavorites).toHaveBeenCalledWith({ userId: "user-1" });
        expect(SettingService.listByUser).not.toHaveBeenCalled();
        expect(screen.getByRole("link", { name: "お気に入り" })).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("heading", { level: 2, name: "お気に入り" })).toBeInTheDocument();
        expect(screen.getByText(/AIで生成したイメージ/)).toBeInTheDocument();

        const cards = screen.getAllByRole("article");
        expect(cards).toHaveLength(2);
        expect(within(cards[0]).getByRole("button", { name: /お気に入りから外す/ })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        cards.forEach((card) => {
            expect(within(card).queryByRole("link", { name: "編集" })).not.toBeInTheDocument();
            expect(within(card).queryByRole("button", { name: "削除" })).not.toBeInTheDocument();
        });
    });

    it("お気に入りが0件なら「まだお気に入りがありません」を表示する", async () => {
        vi.mocked(SettingService.listFavorites).mockResolvedValue([]);

        render(await renderMyPage({ tab: "favorites" }));

        expect(screen.getByText("まだお気に入りがありません")).toBeInTheDocument();
    });
});
