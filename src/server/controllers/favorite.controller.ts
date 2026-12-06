import { setFavoriteSchema } from "@/schemas/favorite";
import { FavoriteService } from "@/server/services/favorite.service";
import type { FavoriteStatusDto } from "@/server/dto/favorite.dto";
import { FavoriteOwnSettingError } from "@/server/errors/favorite.error";
import { SettingNotFoundError } from "@/server/errors/setting.error";

export type SetFavoriteResult =
  | { status: "success"; favorite: FavoriteStatusDto }
  | { status: "invalid"; message: string }
  | { status: "not_found"; message: string }
  | { status: "own"; message: string };

const NOT_FOUND_MESSAGE = "セッティングが見つかりません。すでに削除されている可能性があります";

export const FavoriteController = {
  /**
   * 入力を検証して、ログイン中のユーザーのお気に入りを登録・解除し、操作後の状態を返す。
   * 入力の誤り(zod)は invalid、セッティングが無い(SettingNotFoundError。解除の直後に削除されていた場合を含む)は not_found、
   * 自分の投稿(FavoriteOwnSettingError)は own に変換して返す。想定外のエラー(DB障害など)はそのままthrowする。
   */
  async set(userId: string, input: { settingId: unknown; favorited: unknown }): Promise<SetFavoriteResult> {
    const parsed = setFavoriteSchema.safeParse(input);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "お気に入りを更新できませんでした";
      return { status: "invalid", message };
    }

    const { settingId, favorited } = parsed.data;
    try {
      const favorite = favorited
        ? await FavoriteService.add(userId, settingId)
        : await FavoriteService.remove(userId, settingId);
      return { status: "success", favorite };
    } catch (e) {
      if (e instanceof SettingNotFoundError) {
        return { status: "not_found", message: NOT_FOUND_MESSAGE };
      }
      if (e instanceof FavoriteOwnSettingError) {
        return { status: "own", message: e.message };
      }
      throw e;
    }
  },
};
