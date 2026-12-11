// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FavoriteButton } from "@/components/features/setting/favorite-button";
import type { SetFavoriteActionResult } from "@/app/(main)/settings/actions";
import type { FavoriteStatusDto } from "@/server/dto/favorite.dto";

const { mockedSetFavoriteAction } = vi.hoisted(() => ({
    mockedSetFavoriteAction:
        vi.fn<(input: { settingId: string; favorited: boolean }) => Promise<SetFavoriteActionResult>>(),
}));

vi.mock("@/app/(main)/settings/actions", () => ({
    setFavoriteAction: mockedSetFavoriteAction,
}));

const NOT_FAVORITED: FavoriteStatusDto = { count: 3, favorited: false, isOwn: false };
const FAVORITED: FavoriteStatusDto = { count: 4, favorited: true, isOwn: false };

// Action の完了をテストから決められるようにする
function deferred<T>() {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((r) => {
        resolve = r;
    });
    return { promise, resolve };
}

beforeEach(() => {
    mockedSetFavoriteAction.mockReset();
});

describe("FavoriteButton", () => {
    it("未登録なら「お気に入りに追加」と件数を表示する", () => {
        render(<FavoriteButton settingId="setting-1" initialStatus={NOT_FAVORITED} isLoggedIn />);

        const button = screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" });
        expect(button).toHaveAttribute("aria-pressed", "false");
        expect(button).toHaveTextContent("3");
        expect(button).toBeEnabled();
    });

    it("登録済みなら「お気に入りから外す」と表示する", () => {
        render(<FavoriteButton settingId="setting-1" initialStatus={FAVORITED} isLoggedIn />);

        expect(screen.getByRole("button", { name: "お気に入りから外す(お気に入り 4件)" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
    });

    it("自分の投稿は押せない", () => {
        render(
            <FavoriteButton settingId="setting-1" initialStatus={{ ...NOT_FAVORITED, isOwn: true }} isLoggedIn />,
        );

        expect(
            screen.getByRole("button", { name: "自分の投稿はお気に入りできません(お気に入り 3件)" }),
        ).toBeDisabled();
    });

    it("押すと Action の完了を待たずに表示を切り替え、処理中は押せない。完了後は Action が返した状態で確定する", async () => {
        const user = userEvent.setup();
        const pending = deferred<SetFavoriteActionResult>();
        mockedSetFavoriteAction.mockReturnValue(pending.promise);
        render(<FavoriteButton settingId="setting-1" initialStatus={NOT_FAVORITED} isLoggedIn />);

        await user.click(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" }));

        expect(mockedSetFavoriteAction).toHaveBeenCalledWith({ settingId: "setting-1", favorited: true });
        expect(screen.getByRole("button", { name: "お気に入りから外す(お気に入り 4件)" })).toBeDisabled();

        // ほかのユーザーも同時に登録していた場合など、確定する件数は Action の結果に合わせる
        pending.resolve({ status: "success", favorite: { count: 5, favorited: true, isOwn: false } });

        await waitFor(() => {
            expect(screen.getByRole("button", { name: "お気に入りから外す(お気に入り 5件)" })).toBeEnabled();
        });
    });

    it("登録済みで押すと favorited: false で Action を呼び、解除した状態になる", async () => {
        const user = userEvent.setup();
        mockedSetFavoriteAction.mockResolvedValue({
            status: "success",
            favorite: { count: 3, favorited: false, isOwn: false },
        });
        render(<FavoriteButton settingId="setting-1" initialStatus={FAVORITED} isLoggedIn />);

        await user.click(screen.getByRole("button", { name: "お気に入りから外す(お気に入り 4件)" }));

        expect(mockedSetFavoriteAction).toHaveBeenCalledWith({ settingId: "setting-1", favorited: false });
        await waitFor(() => {
            expect(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" })).toBeEnabled();
        });
    });

    it.each([
        { status: "invalid", message: "お気に入りにするセッティングが正しくありません" },
        { status: "not_found", message: "セッティングが見つかりません" },
    ] as const)("Action が $status を返したら押す前の表示に戻す", async (result) => {
        const user = userEvent.setup();
        mockedSetFavoriteAction.mockResolvedValue(result);
        render(<FavoriteButton settingId="setting-1" initialStatus={NOT_FAVORITED} isLoggedIn />);

        await user.click(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" }));

        await waitFor(() => {
            expect(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" })).toBeEnabled();
        });
    });

    it("Action が throw したら押す前の表示に戻し、カード内にメッセージを出す。次に押したら消す", async () => {
        const user = userEvent.setup();
        mockedSetFavoriteAction.mockRejectedValueOnce(new Error("network error"));
        render(<FavoriteButton settingId="setting-1" initialStatus={NOT_FAVORITED} isLoggedIn />);

        await user.click(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("お気に入りを更新できませんでした");
        expect(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" })).toBeEnabled();

        mockedSetFavoriteAction.mockResolvedValueOnce({ status: "success", favorite: FAVORITED });
        await user.click(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" }));

        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        await waitFor(() => {
            expect(screen.getByRole("button", { name: "お気に入りから外す(お気に入り 4件)" })).toBeEnabled();
        });
    });

    it("Action が own を返したら、以後は押せない表示にする", async () => {
        const user = userEvent.setup();
        mockedSetFavoriteAction.mockResolvedValue({ status: "own", message: "自分の投稿はお気に入りできません" });
        render(<FavoriteButton settingId="setting-1" initialStatus={NOT_FAVORITED} isLoggedIn />);

        await user.click(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" }));

        await waitFor(() => {
            expect(
                screen.getByRole("button", { name: "自分の投稿はお気に入りできません(お気に入り 3件)" }),
            ).toBeDisabled();
        });
    });

    it("未ログインで押すと Action を呼ばず、今のページ(クエリ込み)に戻れるログインの案内を開く", async () => {
        window.history.replaceState({}, "", "/settings?q=a%26b&sort=popular&page=2");
        const user = userEvent.setup();
        render(<FavoriteButton settingId="setting-1" initialStatus={NOT_FAVORITED} isLoggedIn={false} />);

        await user.click(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" }));

        expect(await screen.findByRole("dialog", { name: "ログインが必要です" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "ログイン" })).toHaveAttribute(
            "href",
            `/login?callbackUrl=${encodeURIComponent("/settings?q=a%26b&sort=popular&page=2")}`,
        );
        expect(mockedSetFavoriteAction).not.toHaveBeenCalled();
    });

    it("ログインの案内はキャンセルで閉じ、ハートにフォーカスを戻す", async () => {
        const user = userEvent.setup();
        render(<FavoriteButton settingId="setting-1" initialStatus={NOT_FAVORITED} isLoggedIn={false} />);

        await user.click(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" }));
        await user.click(await screen.findByRole("button", { name: "キャンセル" }));

        await waitFor(() => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });
        await waitFor(() => {
            expect(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" })).toHaveFocus();
        });
    });

    it("表示後にログインが切れて Action が unauthenticated を返したら、押す前の表示に戻してログインの案内を開く", async () => {
        const user = userEvent.setup();
        mockedSetFavoriteAction.mockResolvedValue({ status: "unauthenticated" });
        render(<FavoriteButton settingId="setting-1" initialStatus={NOT_FAVORITED} isLoggedIn />);

        await user.click(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" }));

        expect(await screen.findByRole("dialog", { name: "ログインが必要です" })).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "キャンセル" }));
        expect(
            await screen.findByRole("button", { name: "お気に入りに追加(お気に入り 3件)" }),
        ).toBeEnabled();
    });

    it("サーバーから新しい初期値が届いたら取り込み直す。同じ値なら Action で確定した表示を保つ", async () => {
        const user = userEvent.setup();
        mockedSetFavoriteAction.mockResolvedValue({ status: "success", favorite: FAVORITED });
        const { rerender } = render(
            <FavoriteButton settingId="setting-1" initialStatus={NOT_FAVORITED} isLoggedIn />,
        );

        await user.click(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 3件)" }));
        await waitFor(() => {
            expect(screen.getByRole("button", { name: "お気に入りから外す(お気に入り 4件)" })).toBeEnabled();
        });

        // 値が同じ別のオブジェクトでは上書きしない
        rerender(<FavoriteButton settingId="setting-1" initialStatus={{ ...NOT_FAVORITED }} isLoggedIn />);
        expect(screen.getByRole("button", { name: "お気に入りから外す(お気に入り 4件)" })).toBeInTheDocument();

        rerender(
            <FavoriteButton settingId="setting-1" initialStatus={{ count: 7, favorited: false, isOwn: false }} isLoggedIn />,
        );
        expect(screen.getByRole("button", { name: "お気に入りに追加(お気に入り 7件)" })).toBeInTheDocument();
    });
});
