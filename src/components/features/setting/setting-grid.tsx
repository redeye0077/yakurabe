import type { ReactNode } from "react";
import { DartMark } from "@/components/common/dart-mark";
import { SettingCard } from "@/components/features/setting/setting-card";
import type { SettingListItemDto } from "@/server/dto/setting.dto";

// T は一覧のカードの型。/settings のように表示用の項目(お気に入りの状態など)を足した型でも、そのまま renderActions に渡せるようにする
type SettingGridProps<T extends SettingListItemDto> = {
  settings: T[];
  // カードタイトルの見出しレベル。ページ内の見出し構造に合わせて呼び出し側が決める
  headingLevel: 2 | 3;
  // 0件のときの文言。マイページなど、ページに合わせて変えたい場合に渡す
  emptyMessage?: string;
  // カードごとの操作ボタン。マイページの削除ボタンなど、必要なページだけが渡す
  renderActions?: (setting: T) => ReactNode;
};

// セッティングカードの並び。トップの新着・一覧ページ・マイページで共通に使う
export function SettingGrid<T extends SettingListItemDto>({
  settings,
  headingLevel,
  emptyMessage = "まだセッティングが投稿されていません",
  renderActions,
}: SettingGridProps<T>) {
  if (settings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[12px] border border-dashed border-brand-border bg-white px-6 py-12 text-center">
        <DartMark className="size-[34px] text-brand-muted" />
        <p className="text-[14px] text-brand-muted">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {settings.map((setting) => (
        <SettingCard
          key={setting.id}
          setting={setting}
          headingLevel={headingLevel}
          actions={renderActions?.(setting)}
        />
      ))}
    </div>
  );
}
