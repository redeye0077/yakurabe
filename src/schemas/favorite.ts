import { z } from "zod";

const INVALID_MESSAGE = "お気に入りにするセッティングが正しくありません";

/**
 * お気に入りの登録・解除の入力。favorited は押したあとの状態(true なら登録、false なら解除)。
 * 「切り替え」ではなく状態を送るため、同じ操作が二重に届いても結果は変わらない。
 * settingId の形式(cuid)までは見ず、存在と投稿者の確認は Service 側で行う
 */
export const setFavoriteSchema = z.object({
  settingId: z.string({ error: INVALID_MESSAGE }).trim().min(1, INVALID_MESSAGE),
  favorited: z.boolean({ error: "お気に入りの操作が正しくありません" }),
});

export type SetFavoriteInput = z.infer<typeof setFavoriteSchema>;
