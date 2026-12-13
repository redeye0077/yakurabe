import { connection } from "next/server";
import { auth } from "@/lib/auth";
import { SettingService } from "@/server/services/setting.service";
import { BarrelService } from "@/server/services/barrel.service";
import { SettingGrid } from "@/components/features/setting/setting-grid";
import { SampleImageNote } from "@/components/features/setting/sample-image-note";
import { SettingSearchForm } from "@/components/features/setting/setting-search-form";
import { SettingSortNav } from "@/components/features/setting/setting-sort-nav";
import { FavoriteButton } from "@/components/features/setting/favorite-button";
import { CompareToggleButton } from "@/components/features/compare/compare-toggle-button";
import { CompareBar } from "@/components/features/compare/compare-bar";
import { PaginationNav, type PaginationNavItem } from "@/components/common/pagination-nav";
import { buildPageHref, buildPageItems, calcPageRange } from "@/lib/pagination";
import {
  DEFAULT_SETTING_LIST_SORT,
  parseSettingListQuery,
  SETTINGS_LIST_PATH,
  SETTINGS_PAGE_SIZE,
  type SearchParams,
  type SettingListSort,
} from "@/schemas/setting-list-query";

type SettingsPageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  // DBの最新を毎回表示する。ビルド時に事前生成させない
  await connection();

  const params = await searchParams;
  // page・並び順と検索条件を分ける。不正な値は parse で既定値(sort は新着順、検索条件は undefined)になっている
  const { page: requestedPage, sort, ...search } = parseSettingListQuery(params);
  const hasSearch = Object.values(search).some((value) => value !== undefined);

  // 未ログインでも閲覧できる。ログイン中なら、カードごとのお気に入りの状態(登録済みか・自分の投稿か)も一緒に受け取る
  const session = await auth();
  const viewerId = session?.user?.id ?? null;

  // sort の順(既定は新着順)で1ページ12件。範囲外の page は Service が最後のページ(0件なら1)に補正する。
  // 検索フォームのメーカーの選択肢は一覧と関係なく取れるため、並べて取得する
  const [{ items, total, page, pageSize, totalPages }, makers] = await Promise.all([
    SettingService.listPaged({ page: requestedPage, pageSize: SETTINGS_PAGE_SIZE, sort, search, viewerId }),
    BarrelService.listMakers(),
  ]);

  // リンクは今のクエリを引き継いで page だけを差し替える
  const hrefFor = (target: number) => buildPageHref(SETTINGS_LIST_PATH, params, target);
  const navItems: PaginationNavItem[] = buildPageItems(page, totalPages).map((item) =>
    item.type === "ellipsis"
      ? item
      : { type: "page", page: item.page, href: hrefFor(item.page), current: item.page === page },
  );
  const { from, to } = calcPageRange(page, pageSize, total);

  // 並び順のリンクは検索条件を引き継ぎ、sort だけを差し替えて1ページ目に戻す。既定の新着順は sort を付けない
  const sortHrefFor = (target: SettingListSort) =>
    buildPageHref(
      SETTINGS_LIST_PATH,
      { ...params, sort: target === DEFAULT_SETTING_LIST_SORT ? undefined : target },
      1,
    );

  return (
    <section className="px-6 pt-10 pb-16 md:px-12">
      <h1 className="font-heading text-[24px] font-semibold text-brand-ink">
        セッティング一覧
      </h1>
      <SampleImageNote className="mt-2" />
      <div className="mt-6">
        <SettingSearchForm search={search} sort={sort} makers={makers} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        {total > 0 && (
          <p className="text-[14px] text-brand-muted">
            全{total}件中 {from}〜{to}件
          </p>
        )}
        <SettingSortNav
          className="ml-auto"
          current={sort}
          hrefs={{ latest: sortHrefFor("latest"), popular: sortHrefFor("popular") }}
        />
      </div>
      <div className="mt-6">
        <SettingGrid
          settings={items}
          headingLevel={2}
          // 条件なしの0件は既定の文言(まだ投稿が無い)のままにする
          emptyMessage={hasSearch ? "条件に合うセッティングが見つかりませんでした" : undefined}
          renderActions={(setting) => (
            <>
              <FavoriteButton
                settingId={setting.id}
                initialStatus={{ count: setting.favoriteCount, favorited: setting.favorited, isOwn: setting.isOwn }}
                isLoggedIn={viewerId !== null}
              />
              <CompareToggleButton settingId={setting.id} title={setting.title} />
            </>
          )}
        />
      </div>
      {totalPages > 1 && (
        <PaginationNav
          className="mt-10"
          items={navItems}
          prevHref={page > 1 ? hrefFor(page - 1) : null}
          nextHref={page < totalPages ? hrefFor(page + 1) : null}
        />
      )}
      {/* 比較するセッティングを選んでいるときだけ、下部に固定のバーと、その高さ分の余白を出す */}
      <CompareBar />
    </section>
  );
}
