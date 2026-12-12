import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SettingService } from "@/server/services/setting.service";
import { SettingGrid } from "@/components/features/setting/setting-grid";
import { SettingEditButton } from "@/components/features/setting/setting-edit-button";
import { SettingDeleteButton } from "@/components/features/setting/setting-delete-button";
import { FavoriteButton } from "@/components/features/setting/favorite-button";
import { SampleImageNote } from "@/components/features/setting/sample-image-note";
import { MypageTabNav } from "@/components/features/user/mypage-tab-nav";
import { MYPAGE_TAB_LABELS, parseMypageQuery } from "@/schemas/mypage-query";
import type { SearchParams } from "@/schemas/setting-list-query";
import type { SettingListItemDto, SettingListPageItemDto } from "@/server/dto/setting.dto";

type MyPageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function MyPage({ searchParams }: MyPageProps) {
  // DBの最新を毎回表示する。ビルド時に事前生成させない
  await connection();

  // middlewareで保護済みだが、セッションからuserIdを取れない場合に備えてログイン画面へ戻す
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  // 不正な tab・未指定は自分の投稿にする
  const { tab } = parseMypageQuery(await searchParams);

  return (
    <section className="px-6 pt-10 pb-16 md:px-12">
      <h1 className="font-heading text-[24px] font-semibold text-brand-ink">
        マイページ
      </h1>
      <MypageTabNav className="mt-8" current={tab} />
      {/* タブの切り替えが見出しの役割を持つため、見出しは読み上げ用にだけ置く */}
      <h2 className="sr-only">{MYPAGE_TAB_LABELS[tab]}</h2>
      {tab === "favorites" ? (
        // 自分のお気に入り。登録した日時の新しい順・ページネーションなしで全件を表示する
        <FavoritesTab settings={await SettingService.listFavorites({ userId })} />
      ) : (
        // 自分の投稿のみ。新着順・ページネーションなしで全件を表示する
        <PostsTab settings={await SettingService.listByUser({ userId })} />
      )}
    </section>
  );
}

function PostsTab({ settings }: { settings: SettingListItemDto[] }) {
  return (
    <div className="mt-6">
      <SettingGrid
        settings={settings}
        headingLevel={3}
        emptyMessage="まだ投稿がありません"
        renderActions={(setting) => (
          <>
            <SettingEditButton id={setting.id} />
            <SettingDeleteButton id={setting.id} title={setting.title} />
          </>
        )}
      />
    </div>
  );
}

// ハートを外してもカードは残し、次に開いたときに一覧から消える
function FavoritesTab({ settings }: { settings: SettingListPageItemDto[] }) {
  return (
    <>
      <SampleImageNote className="mt-4" />
      <div className="mt-6">
        <SettingGrid
          settings={settings}
          headingLevel={3}
          emptyMessage="まだお気に入りがありません"
          renderActions={(setting) => (
            <FavoriteButton
              settingId={setting.id}
              initialStatus={{ count: setting.favoriteCount, favorited: setting.favorited, isOwn: setting.isOwn }}
              isLoggedIn
            />
          )}
        />
      </div>
    </>
  );
}
