import { describe, it, expect, vi, beforeEach } from "vitest";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { FavoriteRepository } from "@/server/repositories/favorite.repository";

vi.mock("@/lib/prisma", () => ({
    prisma: {
        favorite: {
            create: vi.fn(),
            deleteMany: vi.fn(),
            count: vi.fn(),
            findUnique: vi.fn(),
            findMany: vi.fn(),
            upsert: vi.fn(),
        },
    },
}));

const mockedCreate = vi.mocked(prisma.favorite.create);
const mockedDeleteMany = vi.mocked(prisma.favorite.deleteMany);
const mockedCount = vi.mocked(prisma.favorite.count);
const mockedFindUnique = vi.mocked(prisma.favorite.findUnique);
const mockedFindMany = vi.mocked(prisma.favorite.findMany);
const mockedUpsert = vi.mocked(prisma.favorite.upsert);

function createKnownRequestError(code: string) {
    return new Prisma.PrismaClientKnownRequestError("test error", { code, clientVersion: "test" });
}

beforeEach(() => {
    vi.clearAllMocks();
});

describe("FavoriteRepository.create", () => {
    it("ユーザーとセッティングを指定して登録し、created を返す", async () => {
        mockedCreate.mockResolvedValue({ id: "favorite-1" } as never);

        await expect(FavoriteRepository.create("user-1", "setting-1")).resolves.toBe("created");

        expect(mockedCreate).toHaveBeenCalledWith({
            data: { userId: "user-1", settingId: "setting-1" },
            select: { id: true },
        });
    });

    it("登録済み(P2002)なら exists を返す", async () => {
        mockedCreate.mockRejectedValue(createKnownRequestError("P2002"));

        await expect(FavoriteRepository.create("user-1", "setting-1")).resolves.toBe("exists");
    });

    it("参照先が無い(P2003)なら missing を返す", async () => {
        mockedCreate.mockRejectedValue(createKnownRequestError("P2003"));

        await expect(FavoriteRepository.create("user-1", "setting-1")).resolves.toBe("missing");
    });

    it("それ以外の Prisma のエラーはそのまま throw する", async () => {
        const error = createKnownRequestError("P2025");
        mockedCreate.mockRejectedValue(error);

        await expect(FavoriteRepository.create("user-1", "setting-1")).rejects.toBe(error);
    });

    it("Prisma 以外のエラーもそのまま throw する", async () => {
        const error = new Error("connection lost");
        mockedCreate.mockRejectedValue(error);

        await expect(FavoriteRepository.create("user-1", "setting-1")).rejects.toBe(error);
    });
});

describe("FavoriteRepository.delete", () => {
    it("ユーザーとセッティングを指定して deleteMany で削除する(該当0件でも throw しない)", async () => {
        mockedDeleteMany.mockResolvedValue({ count: 0 });

        await expect(FavoriteRepository.delete("user-1", "setting-1")).resolves.toBeUndefined();

        expect(mockedDeleteMany).toHaveBeenCalledWith({
            where: { userId: "user-1", settingId: "setting-1" },
        });
    });
});

describe("FavoriteRepository.countBySettingId", () => {
    it("セッティングを指定して件数を数える", async () => {
        mockedCount.mockResolvedValue(3);

        await expect(FavoriteRepository.countBySettingId("setting-1")).resolves.toBe(3);

        expect(mockedCount).toHaveBeenCalledWith({ where: { settingId: "setting-1" } });
    });
});

describe("FavoriteRepository.exists", () => {
    it("登録があれば true を返す", async () => {
        mockedFindUnique.mockResolvedValue({ id: "favorite-1" } as never);

        await expect(FavoriteRepository.exists("user-1", "setting-1")).resolves.toBe(true);

        expect(mockedFindUnique).toHaveBeenCalledWith({
            where: { userId_settingId: { userId: "user-1", settingId: "setting-1" } },
            select: { id: true },
        });
    });

    it("登録が無ければ false を返す", async () => {
        mockedFindUnique.mockResolvedValue(null);

        await expect(FavoriteRepository.exists("user-1", "setting-1")).resolves.toBe(false);
    });
});

describe("FavoriteRepository.findFavoritedSettingIds", () => {
    it("ユーザーと複数のセッティングを指定して1回で取得し、登録済みのセッティングの id を返す", async () => {
        mockedFindMany.mockResolvedValue([{ settingId: "setting-2" }] as never);

        await expect(
            FavoriteRepository.findFavoritedSettingIds("user-1", ["setting-1", "setting-2"]),
        ).resolves.toEqual(["setting-2"]);

        expect(mockedFindMany).toHaveBeenCalledTimes(1);
        expect(mockedFindMany).toHaveBeenCalledWith({
            where: { userId: "user-1", settingId: { in: ["setting-1", "setting-2"] } },
            select: { settingId: true },
        });
    });

    it("セッティングが空なら問い合わせずに空配列を返す", async () => {
        await expect(FavoriteRepository.findFavoritedSettingIds("user-1", [])).resolves.toEqual([]);

        expect(mockedFindMany).not.toHaveBeenCalled();
    });
});

describe("FavoriteRepository.upsertSampleFavorite", () => {
    it("(userId, settingId) の組をキーに upsert し、登録済みでも登録日時を上書きする", async () => {
        mockedUpsert.mockResolvedValue({ id: "favorite-1" } as never);
        const createdAt = new Date("2026-10-08T19:35:00+09:00");

        await FavoriteRepository.upsertSampleFavorite({ userId: "user-1", settingId: "setting-1", createdAt });

        expect(mockedUpsert).toHaveBeenCalledWith({
            where: { userId_settingId: { userId: "user-1", settingId: "setting-1" } },
            create: { userId: "user-1", settingId: "setting-1", createdAt },
            update: { createdAt },
            select: { id: true },
        });
    });
});
