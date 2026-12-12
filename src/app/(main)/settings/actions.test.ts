import { describe, it, expect, vi, beforeEach } from "vitest";
import { revalidatePath } from "next/cache";
import { createSettingImageUploadAction, setFavoriteAction } from "@/app/(main)/settings/actions";
import { SettingController } from "@/server/controllers/setting.controller";
import { FavoriteController } from "@/server/controllers/favorite.controller";

const { mockedAuth } = vi.hoisted(() => ({
    mockedAuth: vi.fn<() => Promise<{ user?: { id?: string } } | null>>(),
}));

vi.mock("@/lib/auth", () => ({
    auth: mockedAuth,
}));

vi.mock("@/server/controllers/setting.controller", () => ({
    SettingController: {
        createImageUpload: vi.fn(),
    },
}));

vi.mock("@/server/controllers/favorite.controller", () => ({
    FavoriteController: {
        set: vi.fn(),
    },
}));

vi.mock("next/cache", () => ({
    revalidatePath: vi.fn(),
}));

const mockedCreateImageUpload = vi.mocked(SettingController.createImageUpload);
const mockedSetFavorite = vi.mocked(FavoriteController.set);
const mockedRevalidatePath = vi.mocked(revalidatePath);

beforeEach(() => {
    vi.clearAllMocks();
    mockedAuth.mockResolvedValue({ user: { id: "user-1" } });
});

describe("createSettingImageUploadAction", () => {
    it("ログイン中のユーザーと入力で Controller を呼び、結果をそのまま返す", async () => {
        const result = {
            status: "success" as const,
            upload: { url: "http://localhost:9090/yakurabe-dev", fields: {}, key: "settings/user-1/x.png" },
        };
        mockedCreateImageUpload.mockResolvedValue(result);

        await expect(createSettingImageUploadAction({ contentType: "image/png", size: 1024 })).resolves.toBe(result);
        expect(mockedCreateImageUpload).toHaveBeenCalledWith("user-1", { contentType: "image/png", size: 1024 });
    });

    it.each([
        ["セッションが無い", null],
        ["ユーザー id が無い", { user: {} }],
    ])("%s なら Controller を呼ばずに unauthenticated を返す", async (_label, session) => {
        mockedAuth.mockResolvedValue(session);

        await expect(createSettingImageUploadAction({ contentType: "image/png", size: 1024 })).resolves.toEqual({
            status: "unauthenticated",
        });
        expect(mockedCreateImageUpload).not.toHaveBeenCalled();
    });
});

describe("setFavoriteAction", () => {
    it("ログイン中のユーザーと入力で Controller を呼び、結果をそのまま返す。成功時は一覧を読み直さない", async () => {
        const result = { status: "success" as const, favorite: { count: 1, favorited: true, isOwn: false } };
        mockedSetFavorite.mockResolvedValue(result);

        await expect(setFavoriteAction({ settingId: "setting-1", favorited: true })).resolves.toBe(result);
        expect(mockedSetFavorite).toHaveBeenCalledWith("user-1", { settingId: "setting-1", favorited: true });
        expect(mockedRevalidatePath).not.toHaveBeenCalled();
    });

    it("not_found のときだけ /settings と /mypage を読み直す", async () => {
        const result = { status: "not_found" as const, message: "セッティングが見つかりません" };
        mockedSetFavorite.mockResolvedValue(result);

        await expect(setFavoriteAction({ settingId: "setting-1", favorited: false })).resolves.toBe(result);
        expect(mockedRevalidatePath).toHaveBeenCalledTimes(2);
        expect(mockedRevalidatePath).toHaveBeenCalledWith("/settings");
        expect(mockedRevalidatePath).toHaveBeenCalledWith("/mypage");
    });

    it.each([
        ["invalid", { status: "invalid" as const, message: "不正" }],
        ["own", { status: "own" as const, message: "自分" }],
    ])("%s のときは一覧を読み直さない", async (_label, result) => {
        mockedSetFavorite.mockResolvedValue(result);

        await expect(setFavoriteAction({ settingId: "setting-1", favorited: true })).resolves.toBe(result);
        expect(mockedRevalidatePath).not.toHaveBeenCalled();
    });

    it.each([
        ["セッションが無い", null],
        ["ユーザー id が無い", { user: {} }],
    ])("%s なら Controller を呼ばずに unauthenticated を返す", async (_label, session) => {
        mockedAuth.mockResolvedValue(session);

        await expect(setFavoriteAction({ settingId: "setting-1", favorited: true })).resolves.toEqual({
            status: "unauthenticated",
        });
        expect(mockedSetFavorite).not.toHaveBeenCalled();
        expect(mockedRevalidatePath).not.toHaveBeenCalled();
    });
});
