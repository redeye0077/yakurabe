"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { SettingController } from "@/server/controllers/setting.controller";
import { FavoriteController, type SetFavoriteResult } from "@/server/controllers/favorite.controller";
import type { SettingImageUploadResult } from "@/types/setting-form";

/**
 * セッティング画像のアップロード先(署名付き POST)を発行する Server Action。登録・編集フォームの送信時に呼ばれる。
 * 未ログインなら発行せず unauthenticated を返す(続けて呼ばれる保存の Action がログイン画面へリダイレクトする)。
 */
export async function createSettingImageUploadAction(input: {
  contentType: string;
  size: number;
}): Promise<SettingImageUploadResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { status: "unauthenticated" };
  }

  return SettingController.createImageUpload(userId, input);
}

export type SetFavoriteActionResult = SetFavoriteResult | { status: "unauthenticated" };

/**
 * 一覧のハートから呼ばれる、お気に入りの登録・解除の Server Action。favorited は押したあとの状態。
 * 未ログイン(セッション切れ)なら Controller を呼ばず unauthenticated を返す(画面がログインを促すダイアログを開く)。
 * 成功時は一覧を読み直さない(人気順で押した直後にカードの並びが入れ替わらないよう、表示は返した状態で確定する)。
 * not_found のときだけ、削除されたセッティングのカードを消すため一覧とマイページ(お気に入りのタブ)を読み直す
 */
export async function setFavoriteAction(input: {
  settingId: string;
  favorited: boolean;
}): Promise<SetFavoriteActionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { status: "unauthenticated" };
  }

  const result = await FavoriteController.set(userId, input);
  if (result.status === "not_found") {
    revalidatePath("/settings");
    revalidatePath("/mypage");
  }
  return result;
}
