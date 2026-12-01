import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Barrel } from "@prisma/client";
import { BarrelService } from "@/server/services/barrel.service";
import { BarrelRepository } from "@/server/repositories/barrel.repository";

vi.mock("@/server/repositories/barrel.repository", () => ({
    BarrelRepository: {
        findAll: vi.fn(),
        findDistinctMakers: vi.fn(),
        upsert: vi.fn(),
    },
}));

const mockedFindAll = vi.mocked(BarrelRepository.findAll);
const mockedFindDistinctMakers = vi.mocked(BarrelRepository.findDistinctMakers);
const mockedUpsert = vi.mocked(BarrelRepository.upsert);

function createMockBarrel(overrides: Partial<Barrel> = {}): Barrel {
    return {
        id: "barrel-1",
        name: "テストバレル",
        maker: "テストメーカー",
        price: 10000,
        imageUrl: "https://example.com/barrel.png",
        hiveUrl: "https://example.com/hive",
        weight: 20,
        totalLength: 40,
        maxDiameter: 7.5,
        material: "タングステン",
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
        ...overrides,
    };
}

beforeEach(() => {
    vi.clearAllMocks();
});

describe("BarrelService.listAll", () => {
    it("Repositoryの全件取得を呼び、DTOの形に変換された結果を返す", async () => {
        mockedFindAll.mockResolvedValue([
            createMockBarrel({ id: "barrel-1", name: "テストバレルA", price: 10000, weight: 20 }),
            createMockBarrel({ id: "barrel-2", name: "テストバレルB", price: 15000, weight: 18.5 }),
        ]);

        const result = await BarrelService.listAll();

        expect(mockedFindAll).toHaveBeenCalledTimes(1);
        expect(result).toEqual([
            { id: "barrel-1", name: "テストバレルA", price: 10000, weight: 20 },
            { id: "barrel-2", name: "テストバレルB", price: 15000, weight: 18.5 },
        ]);
    });

    it("バレルが0件の場合は空配列を返す", async () => {
        mockedFindAll.mockResolvedValue([]);

        const result = await BarrelService.listAll();

        expect(result).toEqual([]);
    });

    it("結果にmaker/imageUrl等の余分なフィールドが含まれない", async () => {
        mockedFindAll.mockResolvedValue([createMockBarrel()]);

        const result = await BarrelService.listAll();

        expect(Object.keys(result[0]).sort()).toEqual(
            ["id", "name", "price", "weight"].sort()
        );
    });
});

describe("BarrelService.listMakers", () => {
    it("Repositoryのメーカー一覧を呼び、Repositoryの並び順のまま文字列の配列にして返す", async () => {
        mockedFindDistinctMakers.mockResolvedValue([
            { maker: "COSMO DARTS" },
            { maker: "TARGET" },
            { maker: "TRiNiDAD" },
        ]);

        const result = await BarrelService.listMakers();

        expect(mockedFindDistinctMakers).toHaveBeenCalledTimes(1);
        expect(result).toEqual(["COSMO DARTS", "TARGET", "TRiNiDAD"]);
    });

    it("バレルが0件の場合は空配列を返す", async () => {
        mockedFindDistinctMakers.mockResolvedValue([]);

        const result = await BarrelService.listMakers();

        expect(result).toEqual([]);
    });
});

describe("BarrelService.upsert", () => {
    it("受け取ったidと入力をそのままRepositoryに渡す", async () => {
        const input = {
            name: "テストバレル",
            maker: "テストメーカー",
            price: 10000,
            imageUrl: "https://example.com/barrel.png",
            weight: 20,
            totalLength: 40,
            maxDiameter: 7.5,
            material: "タングステン",
        };

        await BarrelService.upsert("barrel-1", input);

        expect(mockedUpsert).toHaveBeenCalledWith("barrel-1", input);
    });
});
