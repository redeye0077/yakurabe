import { FavoriteRepository } from "@/server/repositories/favorite.repository";
import { SettingRepository } from "@/server/repositories/setting.repository";
import { FavoriteStatusDto } from "@/server/dto/favorite.dto";
import { FavoriteOwnSettingError } from "@/server/errors/favorite.error";
import { SettingNotFoundError } from "@/server/errors/setting.error";

export const FavoriteService = {
  // セッティングのお気に入りの状態を返す。未ログイン(userId が null)なら favorited と isOwn は false。
  // セッティングが無ければ SettingNotFoundError
  async getStatus(settingId: string, userId: string | null): Promise<FavoriteStatusDto> {
    const setting = await SettingRepository.findOwnerById(settingId);
    if (!setting) {
      throw new SettingNotFoundError();
    }

    const [count, favorited] = await Promise.all([
      FavoriteRepository.countBySettingId(settingId),
      userId === null ? Promise.resolve(false) : FavoriteRepository.exists(userId, settingId),
    ]);
    return { count, favorited, isOwn: userId !== null && setting.userId === userId };
  },

  // お気に入りに登録し、登録後の状態を返す。登録済みならそのまま成功扱いにする(二重に押しても件数は増えない)。
  // 自分の投稿なら FavoriteOwnSettingError、セッティングが無ければ SettingNotFoundError
  async add(userId: string, settingId: string): Promise<FavoriteStatusDto> {
    const setting = await SettingRepository.findOwnerById(settingId);
    if (!setting) {
      throw new SettingNotFoundError();
    }
    if (setting.userId === userId) {
      throw new FavoriteOwnSettingError();
    }

    // 確認してから登録するまでの間に、セッティングが削除された場合
    const result = await FavoriteRepository.create(userId, settingId);
    if (result === "missing") {
      throw new SettingNotFoundError();
    }

    return FavoriteService.getStatus(settingId, userId);
  },

  // お気に入りを解除し、解除後の状態を返す。登録していなくても成功扱いにする。
  // セッティングが無ければ SettingNotFoundError(削除時に Cascade でお気に入りも消えている)
  async remove(userId: string, settingId: string): Promise<FavoriteStatusDto> {
    await FavoriteRepository.delete(userId, settingId);
    return FavoriteService.getStatus(settingId, userId);
  },

  // Seed 専用(サンプルユーザー同士のお気に入り)。APIからは公開しない。再実行しても重複しないよう upsert する。
  // 登録ボタンと同じルールで、自分の投稿なら FavoriteOwnSettingError、セッティングが無ければ SettingNotFoundError
  // (Seed のデータの誤りに気づけるようにする)
  async upsertSampleFavorite(data: { userId: string; settingId: string; createdAt: Date }): Promise<void> {
    const setting = await SettingRepository.findOwnerById(data.settingId);
    if (!setting) {
      throw new SettingNotFoundError();
    }
    if (setting.userId === data.userId) {
      throw new FavoriteOwnSettingError();
    }

    await FavoriteRepository.upsertSampleFavorite(data);
  },
};
