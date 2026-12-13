// セッティングのお気に入りの状態。ハートの表示(件数・登録済みか・自分の投稿か)に使う
export type FavoriteStatusDto = {
  count: number;
  favorited: boolean; // 未ログインなら false
  isOwn: boolean; // 自分の投稿なら true(ハートを押せないようにする)。未ログインなら false
};
