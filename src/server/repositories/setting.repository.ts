import { Prisma, type SettingLevel as PrismaSettingLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { SettingLevel } from "@/schemas/setting-level";
import type { SettingListQuery, SettingListSort } from "@/schemas/setting-list-query";
import {
  SETTING_PRICE_RANGES,
  SETTING_WEIGHT_RANGES,
  type SettingPriceRangeKey,
} from "@/schemas/setting-search-range";

// 自前の SettingLevel(src/schemas/setting-level.ts)と Prisma の enum が同じ値か、双方向で型チェックする。
// 片方にだけ値を足す・消すと、どちらかが false になり typecheck で失敗する(実行時には何もしない)
type OwnLevelsExistInPrisma = SettingLevel extends PrismaSettingLevel ? true : false; // 自前 → Prisma
type PrismaLevelsExistInOwn = PrismaSettingLevel extends SettingLevel ? true : false; // Prisma → 自前
const settingLevelMatchesPrisma: [OwnLevelsExistInPrisma, PrismaLevelsExistInOwn] = [true, true];
void settingLevelMatchesPrisma;

export type UpsertSettingInput = {
  userId: string;
  title: string;
  description: string | null;
  level: SettingLevel | null; // 対象レベル。未設定なら null
  imageKey: string | null; // S3 の保存先キー。表示用 URL は Service で組み立てる
  barrelId: string;
  shaftId: string | null;
  flightId: string;
  tipId: string;
  createdAt: Date;
};

// 登録フォームからの新規作成用。createdAt は DB の既定値(現在時刻)に任せる
export type CreateSettingRecordInput = Omit<UpsertSettingInput, "createdAt">;

// 一覧カードの表示に必要な項目。新着一覧とマイページで共通に使う
const settingListItemSelect = {
  id: true,
  title: true,
  level: true,
  imageKey: true,
  createdAt: true,
  userId: true, // 一覧のハートで自分の投稿か(isOwn)を判定する。DTO には含めない
  user: { select: { username: true } },
  barrel: { select: { name: true, weight: true, price: true } },
  shaft: { select: { name: true, price: true } },
  flight: { select: { name: true, price: true } },
  tip: { select: { name: true, price: true } },
  _count: { select: { favorites: true } }, // お気に入り数
} satisfies Prisma.SettingSelect;

export type SettingListItemRecord = Prisma.SettingGetPayload<{ select: typeof settingListItemSelect }>;

// 一覧の絞り込み条件。where に反映している条件だけを持つ。
// 合計価格は保存していないため where では絞り込めない。price は findIdsByTotalPrice で先に id を取り、
// idsInPriceRange として渡す(count と findMany で生 SQL を2回実行しないため)
export type SettingListFilter = Pick<SettingListQuery, "q" | "level" | "weight" | "maker"> & {
  // 合計価格が範囲内のセッティングの id。undefined なら条件なし。空配列なら0件になる
  idsInPriceRange?: readonly string[];
};

/**
 * 一覧の並び順を orderBy に変換する。
 * どちらも最後は新着順(同時刻は id 順)にし、ページをまたいでも順番が揺れないようにする。
 * popular はお気に入り数の多い順で、数が同じなら新着順にする
 */
const SETTING_LIST_ORDER_BY: Record<SettingListSort, Prisma.SettingOrderByWithRelationInput[]> = {
  latest: [{ createdAt: "desc" }, { id: "desc" }],
  popular: [{ favorites: { _count: "desc" } }, { createdAt: "desc" }, { id: "desc" }],
};

// LIKE の特殊文字(\ % _)を文字どおりに探すためのエスケープ。Prisma の contains はエスケープしない
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

// 一覧の where を作る。件数(count)と取得(findMany)で同じ条件になるよう、ここだけで組み立てる。
// undefined の条件は付けない
function buildSettingListWhere(filter: SettingListFilter): Prisma.SettingWhereInput {
  const where: Prisma.SettingWhereInput = {};
  if (filter.q !== undefined) {
    where.title = { contains: escapeLike(filter.q) };
  }
  if (filter.level !== undefined) {
    where.level = filter.level;
  }

  // 重量(バレル重量)とメーカー(バレルのメーカー)はどちらも barrel の条件なので、1つのオブジェクトにまとめる
  const barrel: Prisma.BarrelWhereInput = {};
  if (filter.weight !== undefined) {
    const { min, max } = SETTING_WEIGHT_RANGES[filter.weight];
    // 下限は含み、上限は含まない。上限が無い区切り(20g以上)は lt を付けない
    barrel.weight = max === null ? { gte: min } : { gte: min, lt: max };
  }
  if (filter.maker !== undefined) {
    // 完全一致。照合順序(utf8mb4_unicode_ci)のため大文字小文字は区別されない
    barrel.maker = filter.maker;
  }
  if (Object.keys(barrel).length > 0) {
    where.barrel = barrel;
  }

  if (filter.idsInPriceRange !== undefined) {
    where.id = { in: [...filter.idsInPriceRange] };
  }
  return where;
}

// 比較ページの表示と差分の計算に必要な項目。パーツの同じ/違うを id で判定するため、一覧用の select にパーツの id を足す
const settingCompareSelect = {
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
} satisfies Prisma.SettingSelect;

export type SettingCompareRecord = Prisma.SettingGetPayload<{ select: typeof settingCompareSelect }>;

// 編集フォームの初期値と、編集前の投稿者の確認に必要な項目
const settingEditSelect = {
  userId: true,
  title: true,
  description: true,
  level: true,
  imageKey: true,
  barrelId: true,
  shaftId: true,
  flightId: true,
  tipId: true,
} satisfies Prisma.SettingSelect;

export type SettingEditRecord = Prisma.SettingGetPayload<{ select: typeof settingEditSelect }>;

// 編集フォームからの更新用。投稿者・投稿日時は変更しない。
// imageKey は新しい画像に差し替えるときだけ渡す(渡さなければ既存の画像をそのまま残す。null で外す操作は無い)
export type UpdateSettingRecordInput = Omit<CreateSettingRecordInput, "userId" | "imageKey"> & {
  imageKey?: string;
};

// 更新の結果。not_found は該当なし(P2025)、image_key_taken は imageKey が別のセッティングで使われている(P2002)
export type UpdateSettingRecordResult = "updated" | "not_found" | "image_key_taken";

// imageKey の UNIQUE 制約名(prisma/migrations の CREATE UNIQUE INDEX)
const IMAGE_KEY_UNIQUE_INDEX = "setting_imageKey_key";

/**
 * imageKey の UNIQUE 制約違反(P2002)か。
 * driver adapter(mariadb)経由では meta.target が付かず、meta.driverAdapterError.cause.constraint に
 * 制約名(index)が入るため両方を見る。どちらでも imageKey と判定できなければ false
 */
function isImageKeyUniqueViolation(e: unknown): boolean {
  if (!(e instanceof Prisma.PrismaClientKnownRequestError) || e.code !== "P2002") {
    return false;
  }
  const meta: Record<string, unknown> = e.meta ?? {};

  const target = meta.target;
  if (target === "imageKey" || target === IMAGE_KEY_UNIQUE_INDEX) return true;
  if (Array.isArray(target) && target.includes("imageKey")) return true;

  const constraint = getProperty(getProperty(meta.driverAdapterError, "cause"), "constraint");
  if (getProperty(constraint, "index") === IMAGE_KEY_UNIQUE_INDEX) return true;
  const fields = getProperty(constraint, "fields");
  return Array.isArray(fields) && fields.includes("imageKey");
}

function getProperty(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>)[key] : undefined;
}

export const SettingRepository = {
  // 新着順。take を省略すると全件を返す
  async findLatest(take?: number) {
    return prisma.setting.findMany({
      // 投稿日時が同じでも表示順が揺れないよう、idで順序を確定させる
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take,
      select: settingListItemSelect,
    });
  },

  // /settings のページネーション用。条件に合う件数を返す
  async countForList(filter: SettingListFilter): Promise<number> {
    return prisma.setting.count({ where: buildSettingListWhere(filter) });
  },

  // /settings のページネーション用。条件に合うセッティングを sort の順で skip 件飛ばして take 件返す
  async findPaged(
    filter: SettingListFilter,
    sort: SettingListSort,
    paging: { skip: number; take: number },
  ) {
    return prisma.setting.findMany({
      where: buildSettingListWhere(filter),
      orderBy: SETTING_LIST_ORDER_BY[sort],
      skip: paging.skip,
      take: paging.take,
      select: settingListItemSelect,
    });
  },

  /**
   * /settings の price(合計価格)の絞り込み用。合計価格が区切りの範囲内のセッティングの id を返す(順不同)。
   * 下限は含み、上限は含まない。上限が無い区切りは下限だけで絞り込む。
   * 合計価格の計算は calcTotalPrice(src/lib/setting-price.ts)と同じルールにする
   * (一体型フライトはシャフトが null のため、LEFT JOIN してシャフト分を 0 にする)。
   * min・max は Prisma.sql のパラメータとして渡し、文字列の連結で SQL を作らない
   */
  async findIdsByTotalPrice(price: SettingPriceRangeKey): Promise<string[]> {
    const { min, max } = SETTING_PRICE_RANGES[price];
    const totalPrice = Prisma.sql`(b.price + COALESCE(sh.price, 0) + f.price + t.price)`;
    const upper = max === null ? Prisma.empty : Prisma.sql`AND ${totalPrice} < ${max}`;
    const rows = await prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
      SELECT s.id
      FROM setting s
      JOIN barrel b ON b.id = s.barrelId
      LEFT JOIN shaft sh ON sh.id = s.shaftId
      JOIN flight f ON f.id = s.flightId
      JOIN tip t ON t.id = s.tipId
      WHERE ${totalPrice} >= ${min} ${upper}
    `);
    return rows.map((row) => row.id);
  },

  // マイページ用。指定したユーザーの投稿を新着順で全件返す
  async findByUserId(userId: string) {
    return prisma.setting.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: settingListItemSelect,
    });
  },

  // マイページ用。指定したユーザーがお気に入りに登録したセッティングを、登録した日時の新しい順(同時刻はid順)で全件返す。
  // 登録した日時は favorite にあるため、favorite から引いてセッティングだけを取り出す
  async findFavoritedByUserId(userId: string): Promise<SettingListItemRecord[]> {
    const favorites = await prisma.favorite.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { setting: { select: settingListItemSelect } },
    });
    return favorites.map((favorite) => favorite.setting);
  },

  // 比較ページ用。指定した id のセッティングを返す。並び順は保証しない(ids の順に並べるのは Service で行う)。
  // 見つからない id は結果に含まれない
  async findByIds(ids: readonly string[]) {
    return prisma.setting.findMany({
      where: { id: { in: [...ids] } },
      select: settingCompareSelect,
    });
  },

  // 削除前の投稿者の確認用。存在しなければ null を返す
  async findOwnerById(id: string) {
    return prisma.setting.findUnique({
      where: { id },
      select: { userId: true },
    });
  },

  // 編集用。存在しなければ null を返す
  async findById(id: string) {
    return prisma.setting.findUnique({
      where: { id },
      select: settingEditSelect,
    });
  },

  // 指定したユーザーの投稿なら物理削除し、削除した行の imageKey を返す(画像の後片付け用)。
  // 該当が無ければ(P2025)null を返す
  async delete(id: string, userId: string): Promise<{ imageKey: string | null } | null> {
    try {
      return await prisma.setting.delete({
        where: { id, userId },
        select: { imageKey: true },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
        return null;
      }
      throw e;
    }
  },

  // 指定したユーザーの投稿なら更新する。該当が無ければ(P2025)not_found、
  // imageKey がすでに別のセッティングで使われていれば(P2002)image_key_taken を返す。それ以外のエラーは throw する
  async update(id: string, userId: string, data: UpdateSettingRecordInput): Promise<UpdateSettingRecordResult> {
    try {
      await prisma.setting.update({
        where: { id, userId },
        data,
        select: { id: true },
      });
      return "updated";
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
        return "not_found";
      }
      if (isImageKeyUniqueViolation(e)) {
        return "image_key_taken";
      }
      throw e;
    }
  },

  // 作成したセッティングの id を返す。imageKey がすでに別のセッティングで使われていれば(P2002)null を返す。
  // imageKey 以外の P2002 はそのまま throw する
  async create(data: CreateSettingRecordInput): Promise<{ id: string } | null> {
    try {
      return await prisma.setting.create({
        data,
        select: { id: true },
      });
    } catch (e) {
      if (isImageKeyUniqueViolation(e)) {
        return null;
      }
      throw e;
    }
  },

  // 画像の保存先キーを使っているセッティングがあるか(使用中の画像を消さないための確認)
  async existsByImageKey(imageKey: string): Promise<boolean> {
    const setting = await prisma.setting.findUnique({
      where: { imageKey },
      select: { id: true },
    });
    return setting !== null;
  },

  // Seedで固定idを使って登録するため、同じidがあれば更新する
  async upsert(id: string, data: UpsertSettingInput) {
    return prisma.setting.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
  },
};
