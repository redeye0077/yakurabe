import { sampleSettings } from "./sample-settings";
import { SAMPLE_USER_IDS } from "./sample-users";

const { takkun, misakichi, youchan, ponzu, yuuto } = SAMPLE_USER_IDS;

// サンプルユーザー同士のお気に入り。人気順(?sort=popular)が新着順と同じ並びに見えないようにするためのもの。
// - 60件のうち20件に、4・3・2・1件のばらつきを持たせて付ける(残りは0件)。1件に付けられるのは投稿者を除く4人まで
// - 新着の上位に偏らないよう、古い投稿にも付ける(人気順の1件目が新着順の1件目と違う並びになる)
// - 投稿者本人は入れない(自分の投稿はお気に入りできない)
export const sampleFavorites: { settingId: string; userIds: string[] }[] = [
  // 4件
  { settingId: "sample-setting-12", userIds: [takkun, youchan, ponzu, yuuto] },
  { settingId: "sample-setting-44", userIds: [misakichi, youchan, ponzu, yuuto] },
  // 3件
  { settingId: "sample-setting-05", userIds: [takkun, misakichi, yuuto] },
  { settingId: "sample-setting-20", userIds: [takkun, misakichi, ponzu] },
  { settingId: "sample-setting-26", userIds: [misakichi, youchan, ponzu] },
  { settingId: "sample-setting-37", userIds: [takkun, youchan, ponzu] },
  // 2件
  { settingId: "sample-setting-08", userIds: [takkun, yuuto] },
  { settingId: "sample-setting-15", userIds: [youchan, ponzu] },
  { settingId: "sample-setting-22", userIds: [misakichi, yuuto] },
  { settingId: "sample-setting-30", userIds: [takkun, youchan] },
  { settingId: "sample-setting-48", userIds: [takkun, misakichi] },
  { settingId: "sample-setting-53", userIds: [youchan, yuuto] },
  // 1件
  { settingId: "sample-setting-03", userIds: [ponzu] },
  { settingId: "sample-setting-10", userIds: [youchan] },
  { settingId: "sample-setting-17", userIds: [misakichi] },
  { settingId: "sample-setting-24", userIds: [yuuto] },
  { settingId: "sample-setting-28", userIds: [takkun] },
  { settingId: "sample-setting-33", userIds: [misakichi] },
  { settingId: "sample-setting-41", userIds: [takkun] },
  { settingId: "sample-setting-58", userIds: [ponzu] },
];

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Seed で登録する1件ずつのお気に入りに展開する。
 * 登録日時は、セッティングの投稿日時から userIds の並びの順に1日ずつ後ろにした固定の日時(Seed を再実行しても変わらない)。
 * sampleSettings に無い settingId は投稿日時が分からないため throw する
 */
export function buildSampleFavoriteRecords(): { userId: string; settingId: string; createdAt: Date }[] {
  const settingCreatedAt = new Map(sampleSettings.map((setting) => [setting.id, setting.createdAt]));

  return sampleFavorites.flatMap(({ settingId, userIds }) => {
    const postedAt = settingCreatedAt.get(settingId);
    if (!postedAt) {
      throw new Error(`サンプルのお気に入りの ${settingId} がサンプルセッティングにありません`);
    }
    return userIds.map((userId, index) => ({
      userId,
      settingId,
      createdAt: new Date(postedAt.getTime() + (index + 1) * ONE_DAY_MS),
    }));
  });
}
