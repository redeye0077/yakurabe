import { describe, expect, it } from "vitest";
import { buildSampleFavoriteRecords, sampleFavorites } from "./sample-favorites";
import { sampleSettings } from "./sample-settings";
import { SAMPLE_USER_IDS } from "./sample-users";

const SAMPLE_USER_ID_LIST: string[] = Object.values(SAMPLE_USER_IDS);
const settingById = new Map(sampleSettings.map((setting) => [setting.id, setting]));
const countBySettingId = new Map(sampleFavorites.map(({ settingId, userIds }) => [settingId, userIds.length]));

// 一覧の並び順(setting.repository.ts の orderBy)と同じく、新しい順(同時刻は id の降順)
const byLatest = (a: { id: string; createdAt: Date }, b: { id: string; createdAt: Date }) =>
  b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id);

describe("サンプルのお気に入りの Seed データ", () => {
  it("settingId はサンプルセッティングにあり、同じセッティングを2回書いていない", () => {
    const settingIds = sampleFavorites.map((favorite) => favorite.settingId);

    expect(settingIds.filter((id) => !settingById.has(id))).toEqual([]);
    expect(new Set(settingIds).size).toBe(settingIds.length);
  });

  it("userIds はサンプルユーザーで、1件の中で重複しない", () => {
    for (const { settingId, userIds } of sampleFavorites) {
      expect(userIds.filter((id) => !SAMPLE_USER_ID_LIST.includes(id)), settingId).toEqual([]);
      expect(new Set(userIds).size, settingId).toBe(userIds.length);
    }
  });

  it("投稿者本人をお気に入りに入れない", () => {
    for (const { settingId, userIds } of sampleFavorites) {
      expect(userIds, settingId).not.toContain(settingById.get(settingId)?.userId);
    }
  });

  it("件数が3種類以上に分かれている(人気順で差が見えるようにする)", () => {
    expect(new Set(countBySettingId.values()).size).toBeGreaterThanOrEqual(3);
  });

  it("人気順の1件目が新着順の1件目と違う", () => {
    const latest = [...sampleSettings].sort(byLatest);
    const popular = [...sampleSettings].sort(
      (a, b) => (countBySettingId.get(b.id) ?? 0) - (countBySettingId.get(a.id) ?? 0) || byLatest(a, b),
    );

    expect(popular[0].id).not.toBe(latest[0].id);
  });
});

describe("buildSampleFavoriteRecords", () => {
  it("userIds の数だけ1件ずつに展開し、(userId, settingId) の組が重複しない", () => {
    const records = buildSampleFavoriteRecords();
    const total = sampleFavorites.reduce((sum, { userIds }) => sum + userIds.length, 0);

    expect(records).toHaveLength(total);
    expect(new Set(records.map((r) => `${r.userId}:${r.settingId}`)).size).toBe(total);
  });

  it("登録日時は、セッティングの投稿日時から userIds の順に1日ずつ後ろにする", () => {
    const records = buildSampleFavoriteRecords().filter((r) => r.settingId === "sample-setting-05");
    const postedAt = settingById.get("sample-setting-05")!.createdAt.getTime();
    const oneDay = 24 * 60 * 60 * 1000;

    expect(records.map((r) => r.createdAt.getTime())).toEqual([
      postedAt + oneDay,
      postedAt + 2 * oneDay,
      postedAt + 3 * oneDay,
    ]);
  });

  it("呼ぶたびに同じ登録日時を返す(Seed を再実行しても変わらない)", () => {
    expect(buildSampleFavoriteRecords()).toEqual(buildSampleFavoriteRecords());
  });
});
