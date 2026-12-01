import { prisma } from "@/lib/prisma";
import { CreateBarrelInput } from "@/schemas/barrel";

export const BarrelRepository = {
  async findAll() {
    return prisma.barrel.findMany({
      // 同名の商品があっても表示順が揺れないよう、idで順序を確定させる
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
  },

  // 検索フォームのメーカーの選択肢に使う。バレルのマスタにあるメーカーを重複なしで名前順に返す。
  // distinct は Prisma がアプリ側で文字列の完全一致でまとめる(大文字・小文字だけ違う表記は別扱い)。
  // 並び順は SQL の ORDER BY のため、照合順序(utf8mb4_unicode_ci)に従う
  async findDistinctMakers() {
    return prisma.barrel.findMany({
      distinct: ["maker"],
      select: { maker: true },
      orderBy: { maker: "asc" },
    });
  },

  // セッティング登録時に、選んだバレルが存在するかの確認に使う。無ければ null を返す
  async findById(id: string) {
    return prisma.barrel.findUnique({
      where: { id },
      select: { id: true },
    });
  },

  // Seedで固定idを使って登録するため、同じidがあれば更新する
  async upsert(id: string, data: CreateBarrelInput) {
    return prisma.barrel.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
  },
};
