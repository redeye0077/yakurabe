import { describe, it, expect, vi, beforeEach } from "vitest";
import { Prisma, type Setting } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
    CreateSettingRecordInput,
    SettingListFilter,
    SettingRepository,
    UpdateSettingRecordInput,
    UpsertSettingInput,
} from "@/server/repositories/setting.repository";

vi.mock("@/lib/prisma", () => ({
    prisma: {
        setting: {
            findMany: vi.fn(),
            count: vi.fn(),
            findUnique: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            upsert: vi.fn(),
            delete: vi.fn(),
        },
        favorite: {
            findMany: vi.fn(),
        },
        $queryRaw: vi.fn(),
    },
}));

const mockedFindMany = vi.mocked(prisma.setting.findMany);
const mockedCount = vi.mocked(prisma.setting.count);
const mockedFindUnique = vi.mocked(prisma.setting.findUnique);
const mockedCreate = vi.mocked(prisma.setting.create);
const mockedUpdate = vi.mocked(prisma.setting.update);
const mockedUpsert = vi.mocked(prisma.setting.upsert);
const mockedDelete = vi.mocked(prisma.setting.delete);
const mockedFavoriteFindMany = vi.mocked(prisma.favorite.findMany);
const mockedQueryRaw = vi.mocked(prisma.$queryRaw);

function createKnownRequestError(code: string) {
    return new Prisma.PrismaClientKnownRequestError("test error", { code, clientVersion: "test" });
}

beforeEach(() => {
    vi.clearAllMocks();
});

describe("SettingRepository.findLatest", () => {
    const expectedQuery = {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
            id: true,
            title: true,
            level: true,
            imageKey: true,
            createdAt: true,
            userId: true,
            user: { select: { username: true } },
            barrel: { select: { name: true, weight: true, price: true } },
            shaft: { select: { name: true, price: true } },
            flight: { select: { name: true, price: true } },
            tip: { select: { name: true, price: true } },
            _count: { select: { favorites: true } },
        },
    };

    it("新着順(同時刻はid順)に、表示に必要な項目だけを指定件数取得する", async () => {
        mockedFindMany.mockResolvedValue([]);

        await SettingRepository.findLatest(4);

        expect(mockedFindMany).toHaveBeenCalledWith({ ...expectedQuery, take: 4 });
    });

    it("件数を省略すると全件を取得する", async () => {
        mockedFindMany.mockResolvedValue([]);

        await SettingRepository.findLatest();

        expect(mockedFindMany).toHaveBeenCalledWith({ ...expectedQuery, take: undefined });
    });
});

describe("SettingRepository.countForList", () => {
    it("条件なしの where で件数を数える", async () => {
        mockedCount.mockResolvedValue(30);

        const result = await SettingRepository.countForList({});

        expect(mockedCount).toHaveBeenCalledWith({ where: {} });
        expect(result).toBe(30);
    });
});

describe("SettingRepository.findPaged", () => {
    it("countForList と同じ where で、新着順(同時刻はid順)に skip / take を指定して取得する", async () => {
        mockedFindMany.mockResolvedValue([]);
        mockedCount.mockResolvedValue(0);

        await SettingRepository.findPaged({}, "latest", { skip: 12, take: 12 });
        await SettingRepository.countForList({});

        expect(mockedFindMany).toHaveBeenCalledWith({
            where: {},
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip: 12,
            take: 12,
            select: {
                id: true,
                title: true,
                level: true,
                imageKey: true,
                createdAt: true,
                userId: true,
                user: { select: { username: true } },
                barrel: { select: { name: true, weight: true, price: true } },
                shaft: { select: { name: true, price: true } },
                flight: { select: { name: true, price: true } },
                tip: { select: { name: true, price: true } },
                _count: { select: { favorites: true } },
            },
        });
        expect(mockedFindMany.mock.calls[0][0]?.where).toEqual(mockedCount.mock.calls[0][0]?.where);
    });

    // Prisma はモックのため、実際の並び(数が同じときに新着順になるか)は開発用データベースで確かめる。
    // ここでは findMany に渡す orderBy までを確かめる
    it("人気順はお気に入り数の多い順、同じ数なら新着順(同時刻はid順)の orderBy で取得する", async () => {
        mockedFindMany.mockResolvedValue([]);

        await SettingRepository.findPaged({}, "popular", { skip: 0, take: 12 });

        expect(mockedFindMany.mock.calls[0][0]?.orderBy).toEqual([
            { favorites: { _count: "desc" } },
            { createdAt: "desc" },
            { id: "desc" },
        ]);
    });

    it("人気順でも、検索条件の where と skip / take は新着順と同じものを渡す", async () => {
        mockedFindMany.mockResolvedValue([]);
        const filter: SettingListFilter = { level: "BEGINNER", idsInPriceRange: ["setting-1"] };

        await SettingRepository.findPaged(filter, "latest", { skip: 12, take: 12 });
        await SettingRepository.findPaged(filter, "popular", { skip: 12, take: 12 });

        const [latest, popular] = mockedFindMany.mock.calls.map(([args]) => args);
        expect(popular?.where).toEqual(latest?.where);
        expect(popular).toMatchObject({ skip: 12, take: 12 });
    });
});

describe("一覧の絞り込み条件(countForList と findPaged の where)", () => {
    // 同じ条件で count と findMany を呼び、それぞれに渡った where を返す
    async function getWheres(filter: SettingListFilter) {
        mockedCount.mockResolvedValue(0);
        mockedFindMany.mockResolvedValue([]);

        await SettingRepository.countForList(filter);
        await SettingRepository.findPaged(filter, "latest", { skip: 0, take: 12 });

        return {
            count: mockedCount.mock.calls[0][0]?.where,
            findMany: mockedFindMany.mock.calls[0][0]?.where,
        };
    }

    // toEqual は値が undefined のキーを無視するため、キーが付かないことまで toStrictEqual で確かめる
    it.each<{ name: string; filter: SettingListFilter; expected: Prisma.SettingWhereInput }>([
        { name: "条件なし", filter: {}, expected: {} },
        { name: "q と level が undefined", filter: { q: undefined, level: undefined }, expected: {} },
        {
            name: "q だけ(title の部分一致。説明文は対象にしない)",
            filter: { q: "ストレート" },
            expected: { title: { contains: "ストレート" } },
        },
        { name: "level だけ", filter: { level: "BEGINNER" }, expected: { level: "BEGINNER" } },
        {
            name: "q と level の両方",
            filter: { q: "ストレート", level: "ADVANCED" },
            expected: { title: { contains: "ストレート" }, level: "ADVANCED" },
        },
        {
            name: "weight と maker が undefined",
            filter: { weight: undefined, maker: undefined },
            expected: {},
        },
        {
            name: "weight が 0-18(18g未満)",
            filter: { weight: "0-18" },
            expected: { barrel: { weight: { gte: 0, lt: 18 } } },
        },
        {
            name: "weight が 18-19(18g台)",
            filter: { weight: "18-19" },
            expected: { barrel: { weight: { gte: 18, lt: 19 } } },
        },
        {
            name: "weight が 19-20(19g台)",
            filter: { weight: "19-20" },
            expected: { barrel: { weight: { gte: 19, lt: 20 } } },
        },
        {
            name: "weight が 20-(20g以上。上限の lt は付けない)",
            filter: { weight: "20-" },
            expected: { barrel: { weight: { gte: 20 } } },
        },
        {
            name: "maker だけ(バレルのメーカーの完全一致)",
            filter: { maker: "TRiNiDAD" },
            expected: { barrel: { maker: "TRiNiDAD" } },
        },
        {
            name: "weight と maker の両方(barrel の条件が両方残る)",
            filter: { weight: "18-19", maker: "TRiNiDAD" },
            expected: { barrel: { weight: { gte: 18, lt: 19 }, maker: "TRiNiDAD" } },
        },
        {
            name: "4条件すべて",
            filter: { q: "ストレート", level: "INTERMEDIATE", weight: "20-", maker: "TRiNiDAD" },
            expected: {
                title: { contains: "ストレート" },
                level: "INTERMEDIATE",
                barrel: { weight: { gte: 20 }, maker: "TRiNiDAD" },
            },
        },
        {
            name: "idsInPriceRange が undefined",
            filter: { idsInPriceRange: undefined },
            expected: {},
        },
        {
            name: "idsInPriceRange あり(id の in)",
            filter: { idsInPriceRange: ["setting-1", "setting-2"] },
            expected: { id: { in: ["setting-1", "setting-2"] } },
        },
        {
            name: "idsInPriceRange が空配列(0件になる in: [])",
            filter: { idsInPriceRange: [] },
            expected: { id: { in: [] } },
        },
        {
            name: "5条件すべて",
            filter: {
                q: "ストレート",
                level: "INTERMEDIATE",
                weight: "20-",
                maker: "TRiNiDAD",
                idsInPriceRange: ["setting-1"],
            },
            expected: {
                title: { contains: "ストレート" },
                level: "INTERMEDIATE",
                barrel: { weight: { gte: 20 }, maker: "TRiNiDAD" },
                id: { in: ["setting-1"] },
            },
        },
    ])("$name: count と findMany に同じ where を渡す", async ({ filter, expected }) => {
        const wheres = await getWheres(filter);

        expect(wheres.count).toStrictEqual(expected);
        expect(wheres.findMany).toStrictEqual(expected);
        expect(wheres.findMany).toStrictEqual(wheres.count);
    });

    // String.raw を使い、バックスラッシュを見たままの文字で書く
    it.each([
        { q: "%", contains: String.raw`\%` },
        { q: "_", contains: String.raw`\_` },
        { q: "\\", contains: String.raw`\\` },
        { q: String.raw`100%_a\b%`, contains: String.raw`100\%\_a\\b\%` },
    ])("q の LIKE の特殊文字をエスケープする($q)", async ({ q, contains }) => {
        const wheres = await getWheres({ q });

        expect(wheres.count).toStrictEqual({ title: { contains } });
        expect(wheres.findMany).toStrictEqual({ title: { contains } });
    });
});

describe("SettingRepository.findIdsByTotalPrice", () => {
    // $queryRaw に渡った SQL の文字列とパラメータを返す。
    // このバージョンの Prisma は Sql クラスを実行時に公開していないため、instanceof ではなく形で確かめる
    function getQuery(): { sql: string; values: unknown[] } {
        const query: unknown = mockedQueryRaw.mock.calls[0][0];
        if (
            typeof query !== "object" ||
            query === null ||
            !("sql" in query) ||
            typeof query.sql !== "string" ||
            !("values" in query) ||
            !Array.isArray(query.values)
        ) {
            throw new Error("$queryRaw に Prisma.sql で組み立てた SQL が渡されていない");
        }
        return { sql: query.sql, values: query.values };
    }

    it.each([
        { price: "0-10000", values: [0, 10000] },
        { price: "10000-15000", values: [10000, 15000] },
        { price: "15000-20000", values: [15000, 20000] },
        { price: "20000-25000", values: [20000, 25000] },
    ] as const)("上限ありの区切り($price)は下限以上・上限未満をパラメータで渡す", async ({ price, values }) => {
        mockedQueryRaw.mockResolvedValue([]);

        await SettingRepository.findIdsByTotalPrice(price);

        const query = getQuery();
        expect(query.values).toEqual(values);
        expect(query.sql).toContain(">= ?");
        expect(query.sql).toContain("< ?");
    });

    it("上限なしの区切り(25000-)は下限だけで絞り込む", async () => {
        mockedQueryRaw.mockResolvedValue([]);

        await SettingRepository.findIdsByTotalPrice("25000-");

        const query = getQuery();
        expect(query.values).toEqual([25000]);
        expect(query.sql).toContain(">= ?");
        expect(query.sql).not.toContain("<");
    });

    it("合計価格はシャフトを LEFT JOIN し、シャフトが無ければ 0 として計算する", async () => {
        mockedQueryRaw.mockResolvedValue([]);

        await SettingRepository.findIdsByTotalPrice("10000-15000");

        const sql = getQuery().sql;
        expect(sql).toContain("LEFT JOIN shaft sh ON sh.id = s.shaftId");
        expect(sql).toContain("(b.price + COALESCE(sh.price, 0) + f.price + t.price)");
    });

    it("取得した行の id だけを配列で返す", async () => {
        mockedQueryRaw.mockResolvedValue([{ id: "setting-1" }, { id: "setting-2" }]);

        await expect(SettingRepository.findIdsByTotalPrice("0-10000")).resolves.toEqual(["setting-1", "setting-2"]);
    });

    it("該当が無ければ空配列を返す", async () => {
        mockedQueryRaw.mockResolvedValue([]);

        await expect(SettingRepository.findIdsByTotalPrice("25000-")).resolves.toEqual([]);
    });
});

describe("SettingRepository.findByUserId", () => {
    it("指定したユーザーの投稿だけを、新着順(同時刻はid順)に一覧と同じ項目で全件取得する", async () => {
        mockedFindMany.mockResolvedValue([]);

        await SettingRepository.findByUserId("user-1");

        expect(mockedFindMany).toHaveBeenCalledWith({
            where: { userId: "user-1" },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            select: {
                id: true,
                title: true,
                level: true,
                imageKey: true,
                createdAt: true,
                userId: true,
                user: { select: { username: true } },
                barrel: { select: { name: true, weight: true, price: true } },
                shaft: { select: { name: true, price: true } },
                flight: { select: { name: true, price: true } },
                tip: { select: { name: true, price: true } },
                _count: { select: { favorites: true } },
            },
        });
    });

    it("投稿が無い場合は空配列を返す", async () => {
        mockedFindMany.mockResolvedValue([]);

        const result = await SettingRepository.findByUserId("user-without-posts");

        expect(result).toEqual([]);
    });
});

describe("SettingRepository.findFavoritedByUserId", () => {
    it("指定したユーザーのお気に入りだけを、登録した日時の新しい順(同時刻はid順)に一覧と同じ項目で全件取得する", async () => {
        mockedFavoriteFindMany.mockResolvedValue([]);

        await SettingRepository.findFavoritedByUserId("user-1");

        expect(mockedFavoriteFindMany).toHaveBeenCalledWith({
            where: { userId: "user-1" },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            select: {
                setting: {
                    select: {
                        id: true,
                        title: true,
                        level: true,
                        imageKey: true,
                        createdAt: true,
                        userId: true,
                        user: { select: { username: true } },
                        barrel: { select: { name: true, weight: true, price: true } },
                        shaft: { select: { name: true, price: true } },
                        flight: { select: { name: true, price: true } },
                        tip: { select: { name: true, price: true } },
                        _count: { select: { favorites: true } },
                    },
                },
            },
        });
    });

    it("取得した順のまま、セッティングだけを取り出して返す", async () => {
        const rows = [{ setting: { id: "setting-2" } }, { setting: { id: "setting-1" } }];
        mockedFavoriteFindMany.mockResolvedValue(rows as never);

        const result = await SettingRepository.findFavoritedByUserId("user-1");

        expect(result).toEqual([{ id: "setting-2" }, { id: "setting-1" }]);
    });
});

describe("SettingRepository.create", () => {
    it("受け取った入力で作成し、作成したセッティングのidだけを返す", async () => {
        const data: CreateSettingRecordInput = {
            userId: "user-1",
            title: "テストセッティング",
            description: null,
            level: null,
            imageKey: null,
            barrelId: "barrel-1",
            shaftId: "shaft-1",
            flightId: "flight-1",
            tipId: "tip-1",
        };

        await SettingRepository.create(data);

        expect(mockedCreate).toHaveBeenCalledWith({
            data,
            select: { id: true },
        });
    });
});

describe("SettingRepository.create の UNIQUE 制約違反", () => {
    const data: CreateSettingRecordInput = {
        userId: "user-1",
        title: "テストセッティング",
        description: null,
        level: null,
        imageKey: "settings/user-1/123e4567-e89b-42d3-a456-426614174000.png",
        barrelId: "barrel-1",
        shaftId: "shaft-1",
        flightId: "flight-1",
        tipId: "tip-1",
    };

    function p2002(meta: Record<string, unknown>) {
        return new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
            code: "P2002",
            clientVersion: "test",
            meta,
        });
    }

    // mariadb の driver adapter 経由の形(meta.target は無く、制約名が入る)
    const adapterMeta = (index: string) => ({
        modelName: "Setting",
        driverAdapterError: {
            name: "DriverAdapterError",
            cause: { kind: "UniqueConstraintViolation", constraint: { index }, table: "setting" },
        },
    });

    it("作成したセッティングの id を返す", async () => {
        mockedCreate.mockResolvedValue({ id: "setting-new" } as unknown as Setting);
        await expect(SettingRepository.create(data)).resolves.toEqual({ id: "setting-new" });
    });

    it.each([
        ["driver adapter の制約名が setting_imageKey_key", adapterMeta("setting_imageKey_key")],
        ["meta.target が [\"imageKey\"]", { target: ["imageKey"] }],
        ["meta.target が \"setting_imageKey_key\"", { target: "setting_imageKey_key" }],
    ])("imageKey の P2002(%s)なら null を返す", async (_label, meta) => {
        mockedCreate.mockRejectedValue(p2002(meta));
        await expect(SettingRepository.create(data)).resolves.toBeNull();
    });

    it.each([
        ["driver adapter の制約名が別の UNIQUE", adapterMeta("setting_other_key")],
        ["meta.target が別の項目", { target: ["title"] }],
        ["meta が空", {}],
    ])("imageKey 以外の P2002(%s)はそのまま throw する", async (_label, meta) => {
        const error = p2002(meta);
        mockedCreate.mockRejectedValue(error);
        await expect(SettingRepository.create(data)).rejects.toBe(error);
    });

    it("P2002 以外のエラーはそのまま throw する", async () => {
        const error = createKnownRequestError("P2003");
        mockedCreate.mockRejectedValue(error);
        await expect(SettingRepository.create(data)).rejects.toBe(error);
    });
});

describe("SettingRepository.existsByImageKey", () => {
    const imageKey = "settings/user-1/123e4567-e89b-42d3-a456-426614174000.png";

    it("imageKey で検索し、見つかれば true", async () => {
        mockedFindUnique.mockResolvedValue({ id: "setting-1" } as unknown as Setting);

        await expect(SettingRepository.existsByImageKey(imageKey)).resolves.toBe(true);
        expect(mockedFindUnique).toHaveBeenCalledWith({ where: { imageKey }, select: { id: true } });
    });

    it("見つからなければ false", async () => {
        mockedFindUnique.mockResolvedValue(null);
        await expect(SettingRepository.existsByImageKey(imageKey)).resolves.toBe(false);
    });
});

describe("SettingRepository.upsert", () => {
    it("idで検索し、無ければidを付けて作成、あれば同じ内容で更新する", async () => {
        const data: UpsertSettingInput = {
            userId: "user-1",
            title: "テストセッティング",
            description: "テスト",
            level: null,
            imageKey: null,
            barrelId: "barrel-1",
            shaftId: null,
            flightId: "flight-1",
            tipId: "tip-1",
            createdAt: new Date("2026-10-01T00:00:00.000Z"),
        };

        await SettingRepository.upsert("setting-1", data);

        expect(mockedUpsert).toHaveBeenCalledWith({
            where: { id: "setting-1" },
            create: { id: "setting-1", ...data },
            update: data,
        });
    });
});

describe("SettingRepository.findByIds", () => {
    it("指定した id のセッティングを、比較に必要な項目(パーツの id を含む)だけ取得する", async () => {
        mockedFindMany.mockResolvedValue([]);

        await SettingRepository.findByIds(["setting-a", "setting-b"]);

        expect(mockedFindMany).toHaveBeenCalledWith({
            where: { id: { in: ["setting-a", "setting-b"] } },
            select: {
                id: true,
                title: true,
                level: true,
                imageKey: true,
                createdAt: true,
                user: { select: { username: true } },
                barrel: { select: { id: true, name: true, weight: true, price: true } },
                shaft: { select: { id: true, name: true, price: true } },
                flight: { select: { id: true, name: true, price: true } },
                tip: { select: { id: true, name: true, price: true } },
            },
        });
    });
});

describe("SettingRepository.findOwnerById", () => {
    it("idで検索し、投稿者のidだけを取得する", async () => {
        mockedFindUnique.mockResolvedValue(null);

        await SettingRepository.findOwnerById("setting-1");

        expect(mockedFindUnique).toHaveBeenCalledWith({
            where: { id: "setting-1" },
            select: { userId: true },
        });
    });
});

describe("SettingRepository.delete", () => {
    it("idと投稿者の両方で絞り込んで削除し、削除した行の imageKey を返す", async () => {
        const imageKey = "settings/user-1/123e4567-e89b-42d3-a456-426614174000.png";
        // 実際の戻り値は select で指定した imageKey だけ。モックの型は select を反映しないため Setting として渡す
        mockedDelete.mockResolvedValue({ imageKey } as Setting);

        const result = await SettingRepository.delete("setting-1", "user-1");

        expect(mockedDelete).toHaveBeenCalledWith({
            where: { id: "setting-1", userId: "user-1" },
            select: { imageKey: true },
        });
        expect(result).toEqual({ imageKey });
    });

    it("画像なしのセッティングなら imageKey は null", async () => {
        mockedDelete.mockResolvedValue({ imageKey: null } as Setting);

        await expect(SettingRepository.delete("setting-1", "user-1")).resolves.toEqual({ imageKey: null });
    });

    it("該当するセッティングが無い(P2025)場合は null を返す", async () => {
        mockedDelete.mockRejectedValue(createKnownRequestError("P2025"));

        const result = await SettingRepository.delete("setting-1", "user-1");

        expect(result).toBeNull();
    });

    it("P2025 以外のエラーはそのまま throw する", async () => {
        const dbError = createKnownRequestError("P2003");
        mockedDelete.mockRejectedValue(dbError);

        await expect(SettingRepository.delete("setting-1", "user-1")).rejects.toBe(dbError);
    });
});

describe("SettingRepository.findById", () => {
    it("idで検索し、編集フォームの初期値と投稿者の確認に必要な項目だけを取得する", async () => {
        mockedFindUnique.mockResolvedValue(null);

        await SettingRepository.findById("setting-1");

        expect(mockedFindUnique).toHaveBeenCalledWith({
            where: { id: "setting-1" },
            select: {
                userId: true,
                title: true,
                level: true,
                description: true,
                imageKey: true,
                barrelId: true,
                shaftId: true,
                flightId: true,
                tipId: true,
            },
        });
    });

    it("見つかった場合は、select で指定した項目の値をそのまま返す", async () => {
        const found = {
            userId: "user-1",
            title: "テストセッティング",
            description: null,
            level: null,
            barrelId: "barrel-1",
            shaftId: null,
            flightId: "flight-1",
            tipId: "tip-1",
        };
        // モックの型は select を反映しないため Setting として渡す
        mockedFindUnique.mockResolvedValue(found as Setting);

        const result = await SettingRepository.findById("setting-1");

        expect(result).toEqual(found);
    });
});

describe("SettingRepository.update", () => {
    const data: UpdateSettingRecordInput = {
        title: "更新後のセッティング",
        description: null,
        level: null,
        barrelId: "barrel-2",
        shaftId: null,
        flightId: "flight-2",
        tipId: "tip-2",
    };

    it("idと投稿者の両方で絞り込んで更新し、updated を返す", async () => {
        // 実際の戻り値は select で指定した id だけ。モックの型は select を反映しないため Setting として渡す
        mockedUpdate.mockResolvedValue({ id: "setting-1" } as Setting);

        const result = await SettingRepository.update("setting-1", "user-1", data);

        expect(mockedUpdate).toHaveBeenCalledWith({
            where: { id: "setting-1", userId: "user-1" },
            data,
            select: { id: true },
        });
        expect(result).toBe("updated");
    });

    it("imageKey を渡さなければ、Prisma にも imageKey を渡さない(既存の画像を null で上書きしない)", async () => {
        mockedUpdate.mockResolvedValue({ id: "setting-1" } as Setting);

        await SettingRepository.update("setting-1", "user-1", data);

        expect(mockedUpdate.mock.calls[0][0].data).not.toHaveProperty("imageKey");
    });

    it("imageKey を渡したときだけ、その値で差し替える", async () => {
        mockedUpdate.mockResolvedValue({ id: "setting-1" } as Setting);
        const imageKey = "settings/user-1/123e4567-e89b-42d3-a456-426614174000.png";

        await SettingRepository.update("setting-1", "user-1", { ...data, imageKey });

        expect(mockedUpdate.mock.calls[0][0].data).toEqual({ ...data, imageKey });
    });

    it("該当するセッティングが無い(P2025)場合は not_found を返す", async () => {
        mockedUpdate.mockRejectedValue(createKnownRequestError("P2025"));

        const result = await SettingRepository.update("setting-1", "user-1", data);

        expect(result).toBe("not_found");
    });

    it("imageKey の UNIQUE 制約違反(P2002)なら image_key_taken を返す", async () => {
        mockedUpdate.mockRejectedValue(
            new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
                code: "P2002",
                clientVersion: "test",
                meta: {
                    driverAdapterError: {
                        cause: { kind: "UniqueConstraintViolation", constraint: { index: "setting_imageKey_key" } },
                    },
                },
            })
        );

        await expect(SettingRepository.update("setting-1", "user-1", data)).resolves.toBe("image_key_taken");
    });

    it("imageKey 以外の P2002 はそのまま throw する", async () => {
        const error = new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
            code: "P2002",
            clientVersion: "test",
            meta: { target: ["title"] },
        });
        mockedUpdate.mockRejectedValue(error);

        await expect(SettingRepository.update("setting-1", "user-1", data)).rejects.toBe(error);
    });

    it("P2025・P2002 以外のエラーはそのまま throw する", async () => {
        const dbError = createKnownRequestError("P2003");
        mockedUpdate.mockRejectedValue(dbError);

        await expect(SettingRepository.update("setting-1", "user-1", data)).rejects.toBe(dbError);
    });
});
