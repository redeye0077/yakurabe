import { describe, it, expect, vi, beforeEach } from "vitest";
import { FavoriteService } from "@/server/services/favorite.service";
import { FavoriteRepository } from "@/server/repositories/favorite.repository";
import { SettingRepository } from "@/server/repositories/setting.repository";
import { FavoriteOwnSettingError } from "@/server/errors/favorite.error";
import { SettingNotFoundError } from "@/server/errors/setting.error";

vi.mock("@/server/repositories/favorite.repository", () => ({
    FavoriteRepository: {
        create: vi.fn(),
        delete: vi.fn(),
        countBySettingId: vi.fn(),
        exists: vi.fn(),
        upsertSampleFavorite: vi.fn(),
    },
}));
vi.mock("@/server/repositories/setting.repository", () => ({
    SettingRepository: {
        findOwnerById: vi.fn(),
    },
}));

const mockedCreate = vi.mocked(FavoriteRepository.create);
const mockedDelete = vi.mocked(FavoriteRepository.delete);
const mockedCountBySettingId = vi.mocked(FavoriteRepository.countBySettingId);
const mockedExists = vi.mocked(FavoriteRepository.exists);
const mockedUpsertSampleFavorite = vi.mocked(FavoriteRepository.upsertSampleFavorite);
const mockedFindOwnerById = vi.mocked(SettingRepository.findOwnerById);

beforeEach(() => {
    vi.clearAllMocks();
});

describe("FavoriteService.getStatus", () => {
    it("ログイン中なら、件数と登録済みかと自分の投稿かを返す", async () => {
        mockedFindOwnerById.mockResolvedValue({ userId: "owner-1" });
        mockedCountBySettingId.mockResolvedValue(5);
        mockedExists.mockResolvedValue(true);

        await expect(FavoriteService.getStatus("setting-1", "user-1")).resolves.toEqual({
            count: 5,
            favorited: true,
            isOwn: false,
        });

        expect(mockedCountBySettingId).toHaveBeenCalledWith("setting-1");
        expect(mockedExists).toHaveBeenCalledWith("user-1", "setting-1");
    });

    it("自分の投稿なら isOwn を true にする", async () => {
        mockedFindOwnerById.mockResolvedValue({ userId: "user-1" });
        mockedCountBySettingId.mockResolvedValue(2);
        mockedExists.mockResolvedValue(false);

        await expect(FavoriteService.getStatus("setting-1", "user-1")).resolves.toEqual({
            count: 2,
            favorited: false,
            isOwn: true,
        });
    });

    it("未ログインなら登録の確認はせず、favorited と isOwn は false にする", async () => {
        mockedFindOwnerById.mockResolvedValue({ userId: "owner-1" });
        mockedCountBySettingId.mockResolvedValue(1);

        await expect(FavoriteService.getStatus("setting-1", null)).resolves.toEqual({
            count: 1,
            favorited: false,
            isOwn: false,
        });

        expect(mockedExists).not.toHaveBeenCalled();
    });

    it("セッティングが無ければ SettingNotFoundError を throw し、件数は数えない", async () => {
        mockedFindOwnerById.mockResolvedValue(null);

        await expect(FavoriteService.getStatus("setting-1", "user-1")).rejects.toThrow(SettingNotFoundError);

        expect(mockedCountBySettingId).not.toHaveBeenCalled();
    });
});

describe("FavoriteService.add", () => {
    it("他人の投稿なら登録し、登録後の状態を返す", async () => {
        mockedFindOwnerById.mockResolvedValue({ userId: "owner-1" });
        mockedCreate.mockResolvedValue("created");
        mockedCountBySettingId.mockResolvedValue(1);
        mockedExists.mockResolvedValue(true);

        await expect(FavoriteService.add("user-1", "setting-1")).resolves.toEqual({
            count: 1,
            favorited: true,
            isOwn: false,
        });

        expect(mockedCreate).toHaveBeenCalledWith("user-1", "setting-1");
    });

    it("登録済み(exists)でもエラーにせず、現在の状態を返す", async () => {
        mockedFindOwnerById.mockResolvedValue({ userId: "owner-1" });
        mockedCreate.mockResolvedValue("exists");
        mockedCountBySettingId.mockResolvedValue(1);
        mockedExists.mockResolvedValue(true);

        await expect(FavoriteService.add("user-1", "setting-1")).resolves.toEqual({
            count: 1,
            favorited: true,
            isOwn: false,
        });
    });

    it("自分の投稿なら FavoriteOwnSettingError を throw し、登録しない", async () => {
        mockedFindOwnerById.mockResolvedValue({ userId: "user-1" });

        await expect(FavoriteService.add("user-1", "setting-1")).rejects.toThrow(FavoriteOwnSettingError);

        expect(mockedCreate).not.toHaveBeenCalled();
    });

    it("セッティングが無ければ SettingNotFoundError を throw し、登録しない", async () => {
        mockedFindOwnerById.mockResolvedValue(null);

        await expect(FavoriteService.add("user-1", "setting-1")).rejects.toThrow(SettingNotFoundError);

        expect(mockedCreate).not.toHaveBeenCalled();
    });

    it("確認後にセッティングが削除されていた(missing)なら SettingNotFoundError を throw する", async () => {
        mockedFindOwnerById.mockResolvedValue({ userId: "owner-1" });
        mockedCreate.mockResolvedValue("missing");

        await expect(FavoriteService.add("user-1", "setting-1")).rejects.toThrow(SettingNotFoundError);

        expect(mockedCountBySettingId).not.toHaveBeenCalled();
    });
});

describe("FavoriteService.remove", () => {
    it("解除し、解除後の状態を返す", async () => {
        mockedDelete.mockResolvedValue();
        mockedFindOwnerById.mockResolvedValue({ userId: "owner-1" });
        mockedCountBySettingId.mockResolvedValue(0);
        mockedExists.mockResolvedValue(false);

        await expect(FavoriteService.remove("user-1", "setting-1")).resolves.toEqual({
            count: 0,
            favorited: false,
            isOwn: false,
        });

        expect(mockedDelete).toHaveBeenCalledWith("user-1", "setting-1");
    });

    it("セッティングが無ければ SettingNotFoundError を throw する", async () => {
        mockedDelete.mockResolvedValue();
        mockedFindOwnerById.mockResolvedValue(null);

        await expect(FavoriteService.remove("user-1", "setting-1")).rejects.toThrow(SettingNotFoundError);
    });
});

describe("FavoriteService.upsertSampleFavorite", () => {
    const data = { userId: "user-1", settingId: "setting-1", createdAt: new Date("2026-10-08T19:35:00+09:00") };

    it("他人の投稿なら upsert する", async () => {
        mockedFindOwnerById.mockResolvedValue({ userId: "owner-1" });
        mockedUpsertSampleFavorite.mockResolvedValue();

        await FavoriteService.upsertSampleFavorite(data);

        expect(mockedFindOwnerById).toHaveBeenCalledWith("setting-1");
        expect(mockedUpsertSampleFavorite).toHaveBeenCalledWith(data);
    });

    it("自分の投稿なら FavoriteOwnSettingError を throw し、upsert しない", async () => {
        mockedFindOwnerById.mockResolvedValue({ userId: "user-1" });

        await expect(FavoriteService.upsertSampleFavorite(data)).rejects.toThrow(FavoriteOwnSettingError);
        expect(mockedUpsertSampleFavorite).not.toHaveBeenCalled();
    });

    it("セッティングが無ければ SettingNotFoundError を throw し、upsert しない", async () => {
        mockedFindOwnerById.mockResolvedValue(null);

        await expect(FavoriteService.upsertSampleFavorite(data)).rejects.toThrow(SettingNotFoundError);
        expect(mockedUpsertSampleFavorite).not.toHaveBeenCalled();
    });
});
