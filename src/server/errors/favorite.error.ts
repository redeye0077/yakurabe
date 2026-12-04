// 自分が投稿したセッティングをお気に入りに登録しようとした場合
export class FavoriteOwnSettingError extends Error {
  constructor(message = "自分のセッティングはお気に入りに登録できません") {
    super(message);
    this.name = "FavoriteOwnSettingError";
  }
}
