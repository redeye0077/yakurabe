import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// お気に入り登録の結果。exists はすでに登録済み(P2002)、missing はセッティングかユーザーが存在しない(P2003)
export type CreateFavoriteResult = "created" | "exists" | "missing";

function isKnownRequestError(e: unknown, code: string): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;
}

export const FavoriteRepository = {
  // 登録する。二重登録(@@unique([userId, settingId]) の違反)と、参照先が無い場合(外部キー違反)は結果で返す。
  // それ以外のエラーは throw する
  async create(userId: string, settingId: string): Promise<CreateFavoriteResult> {
    try {
      await prisma.favorite.create({
        data: { userId, settingId },
        select: { id: true },
      });
      return "created";
    } catch (e) {
      // Favorite の UNIQUE 制約は (userId, settingId) だけなので、P2002 は登録済みとみなす
      if (isKnownRequestError(e, "P2002")) {
        return "exists";
      }
      if (isKnownRequestError(e, "P2003")) {
        return "missing";
      }
      throw e;
    }
  },

  // 解除する。登録されていなくてもエラーにしない(deleteMany は該当0件でも throw しない)
  async delete(userId: string, settingId: string): Promise<void> {
    await prisma.favorite.deleteMany({
      where: { userId, settingId },
    });
  },

  // セッティングのお気に入り件数
  async countBySettingId(settingId: string): Promise<number> {
    return prisma.favorite.count({
      where: { settingId },
    });
  },

  // 指定したユーザーがセッティングをお気に入りに登録しているか
  async exists(userId: string, settingId: string): Promise<boolean> {
    const favorite = await prisma.favorite.findUnique({
      where: { userId_settingId: { userId, settingId } },
      select: { id: true },
    });
    return favorite !== null;
  },

  // 指定したセッティングのうち、ユーザーがお気に入りに登録しているものの id を返す(順不同)。
  // 一覧の1ページ分をまとめて1クエリで調べる。settingIds が空なら問い合わせずに空配列を返す
  async findFavoritedSettingIds(userId: string, settingIds: readonly string[]): Promise<string[]> {
    if (settingIds.length === 0) {
      return [];
    }
    const favorites = await prisma.favorite.findMany({
      where: { userId, settingId: { in: [...settingIds] } },
      select: { settingId: true },
    });
    return favorites.map((favorite) => favorite.settingId);
  },

  // Seed 専用(サンプルユーザー同士のお気に入り)。(userId, settingId) の組をキーに upsert するため、Seed を再実行しても重複しない。
  // 登録日時は Seed のデータで固定する(再実行しても変わらないよう、登録済みでも上書きする)
  async upsertSampleFavorite(data: { userId: string; settingId: string; createdAt: Date }): Promise<void> {
    const { userId, settingId, createdAt } = data;
    await prisma.favorite.upsert({
      where: { userId_settingId: { userId, settingId } },
      create: { userId, settingId, createdAt },
      update: { createdAt },
      select: { id: true },
    });
  },
};
