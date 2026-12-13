import { describe, it, expect, vi, beforeEach } from "vitest";
import { FavoriteController } from "@/server/controllers/favorite.controller";
import { FavoriteService } from "@/server/services/favorite.service";
import { FavoriteOwnSettingError } from "@/server/errors/favorite.error";
import { SettingNotFoundError } from "@/server/errors/setting.error";

vi.mock("@/server/services/favorite.service", () => ({
    FavoriteService: {
        add: vi.fn(),
        remove: vi.fn(),
    },
}));

const mockedAdd = vi.mocked(FavoriteService.add);
const mockedRemove = vi.mocked(FavoriteService.remove);

const NOT_FOUND_MESSAGE = "セッティングが見つかりません。すでに削除されている可能性があります";

beforeEach(() => {
    vi.clearAllMocks();
});

describe("FavoriteController.set", () => {
    it("favorited が true なら、検証後の id で add を呼び、操作後の状態を返す", async () => {
        mockedAdd.mockResolvedValue({ count: 3, favorited: true, isOwn: false });

        const result = await FavoriteController.set("user-1", { settingId: " setting-1 ", favorited: true });

        expect(result).toEqual({ status: "success", favorite: { count: 3, favorited: true, isOwn: false } });
        expect(mockedAdd).toHaveBeenCalledWith("user-1", "setting-1");
        expect(mockedRemove).not.toHaveBeenCalled();
    });

    it("favorited が false なら remove を呼び、操作後の状態を返す", async () => {
        mockedRemove.mockResolvedValue({ count: 2, favorited: false, isOwn: false });

        const result = await FavoriteController.set("user-1", { settingId: "setting-1", favorited: false });

        expect(result).toEqual({ status: "success", favorite: { count: 2, favorited: false, isOwn: false } });
        expect(mockedRemove).toHaveBeenCalledWith("user-1", "setting-1");
        expect(mockedAdd).not.toHaveBeenCalled();
    });

    it.each([
        ["settingId が空", { settingId: "", favorited: true }, "お気に入りにするセッティングが正しくありません"],
        ["settingId が無い", { settingId: null, favorited: true }, "お気に入りにするセッティングが正しくありません"],
        ["favorited が真偽値でない", { settingId: "setting-1", favorited: "true" }, "お気に入りの操作が正しくありません"],
    ])("%s なら Service を呼ばずに invalid を返す", async (_label, input, message) => {
        const result = await FavoriteController.set("user-1", input);

        expect(result).toEqual({ status: "invalid", message });
        expect(mockedAdd).not.toHaveBeenCalled();
        expect(mockedRemove).not.toHaveBeenCalled();
    });

    it("登録しようとしたセッティングが無ければ(SettingNotFoundError)not_found を返す", async () => {
        mockedAdd.mockRejectedValue(new SettingNotFoundError());

        const result = await FavoriteController.set("user-1", { settingId: "setting-1", favorited: true });

        expect(result).toEqual({ status: "not_found", message: NOT_FOUND_MESSAGE });
    });

    it("解除の直後にセッティングが無くなっていた場合(SettingNotFoundError)も not_found を返す", async () => {
        mockedRemove.mockRejectedValue(new SettingNotFoundError());

        const result = await FavoriteController.set("user-1", { settingId: "setting-1", favorited: false });

        expect(result).toEqual({ status: "not_found", message: NOT_FOUND_MESSAGE });
    });

    it("自分のセッティング(FavoriteOwnSettingError)なら own とエラーのメッセージを返す", async () => {
        mockedAdd.mockRejectedValue(new FavoriteOwnSettingError());

        const result = await FavoriteController.set("user-1", { settingId: "setting-1", favorited: true });

        expect(result).toEqual({ status: "own", message: "自分のセッティングはお気に入りに登録できません" });
    });

    it("想定外のエラーはそのまま throw する", async () => {
        const error = new Error("DB error");
        mockedAdd.mockRejectedValue(error);

        await expect(FavoriteController.set("user-1", { settingId: "setting-1", favorited: true })).rejects.toBe(error);
    });
});
