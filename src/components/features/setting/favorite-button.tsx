"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { setFavoriteAction, type SetFavoriteActionResult } from "@/app/(main)/settings/actions";
import { LoginRequiredDialog } from "@/components/features/user/login-required-dialog";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FavoriteStatusDto } from "@/server/dto/favorite.dto";

type FavoriteButtonProps = {
  settingId: string;
  // サーバーから受け取った、一覧を表示した時点のお気に入りの状態
  initialStatus: FavoriteStatusDto;
  isLoggedIn: boolean;
};

const UNEXPECTED_ERROR_MESSAGE = "お気に入りを更新できませんでした";

function isSameStatus(a: FavoriteStatusDto, b: FavoriteStatusDto) {
  return a.count === b.count && a.favorited === b.favorited && a.isOwn === b.isOwn;
}

/**
 * 一覧のカードに置くお気に入り(ハート)のボタン。押すとすぐに見た目を切り替え(useOptimistic)、Action の結果で確定する。
 * 失敗したときは押す前の状態に戻る。自分の投稿は押せない。未ログインで押したときは、ログインを案内する Dialog を開く。
 * Action が throw したとき(想定外のエラーやネットワークの失敗)は、ページ全体をエラー画面にせず、カード内にメッセージを出す
 */
export function FavoriteButton({ settingId, initialStatus, isLoggedIn }: FavoriteButtonProps) {
  // Action が返した状態で確定した表示。一覧を読み直さないため、押したあとはこちらが正になる
  const [status, setStatus] = useState(initialStatus);
  // 並び順の切り替えなどでサーバーから新しい初期値が届いたら取り込み直す。
  // レンダー中の setState は値が変わったときだけにする(毎回 setState すると無限ループになる)
  const [prevInitialStatus, setPrevInitialStatus] = useState(initialStatus);
  if (!isSameStatus(prevInitialStatus, initialStatus)) {
    setPrevInitialStatus(initialStatus);
    setStatus(initialStatus);
  }

  const [optimisticStatus, setOptimisticStatus] = useOptimistic(status);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // ログインを案内する Dialog を開いたときのページ。null なら閉じている
  const [loginReturnTo, setLoginReturnTo] = useState<string | null>(null);

  // 検索条件・並び順・ページも含めて、ログイン後に今のページへ戻れるようにする
  function openLoginDialog() {
    setLoginReturnTo(`${window.location.pathname}${window.location.search}`);
  }

  function handleClick() {
    setErrorMessage(null);
    if (!isLoggedIn) {
      openLoginDialog();
      return;
    }
    const nextFavorited = !optimisticStatus.favorited;
    startTransition(async () => {
      setOptimisticStatus({
        ...optimisticStatus,
        favorited: nextFavorited,
        count: Math.max(0, optimisticStatus.count + (nextFavorited ? 1 : -1)),
      });
      let result: SetFavoriteActionResult;
      try {
        result = await setFavoriteAction({ settingId, favorited: nextFavorited });
      } catch {
        // transition の中で throw したままにすると、エラー境界まで伝わってページ全体がエラー画面になる。
        // status は変えず、transition の終了で押す前の表示に戻す
        setErrorMessage(UNEXPECTED_ERROR_MESSAGE);
        return;
      }
      if (result.status === "success") {
        setStatus(result.favorite);
        return;
      }
      // 他の端末などで自分の投稿と分かった場合は、以後押せないようにする
      if (result.status === "own") {
        setStatus((current) => ({ ...current, isOwn: true, favorited: false }));
      }
      // 一覧を表示したあとにログインが切れていた場合
      if (result.status === "unauthenticated") {
        openLoginDialog();
      }
      // success 以外は(own を除き) status を変えず、transition の終了で押す前の表示に戻す。
      // not_found のカードは Action の再検証で一覧から消える
    });
  }

  const label = optimisticStatus.isOwn
    ? "自分の投稿はお気に入りできません"
    : optimisticStatus.favorited
      ? "お気に入りから外す"
      : "お気に入りに追加";

  return (
    <>
      <button
        type="button"
        aria-label={`${label}(お気に入り ${optimisticStatus.count}件)`}
        aria-pressed={optimisticStatus.favorited}
        disabled={optimisticStatus.isOwn || isPending}
        onClick={handleClick}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1 tabular-nums")}
      >
        {/* 登録済みは、いいねで一般的なピンクで塗る(ブランドカラーとは分け、Tailwind 標準の色を使う) */}
        <Heart
          aria-hidden="true"
          className={cn(
            optimisticStatus.favorited ? "fill-pink-500 text-pink-500" : "text-brand-muted",
          )}
        />
        <span>{optimisticStatus.count}</span>
      </button>
      {/* カードの操作の段は flex-wrap なので、basis-full で次の行に回し、ボタンの並びを崩さない */}
      {errorMessage && (
        <p role="alert" className="order-last basis-full text-right text-[11px] text-destructive">
          {errorMessage}
        </p>
      )}
      <LoginRequiredDialog
        returnTo={loginReturnTo}
        onClose={() => setLoginReturnTo(null)}
        description="お気に入りを使うには、ログインしてください。"
      />
    </>
  );
}
