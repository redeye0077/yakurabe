# CLAUDE.md

このファイルはClaude Codeがこのリポジトリで作業する際に必ず参照するプロジェクトルールです。
コードを書く前に必ずこの内容に従ってください。

## プロジェクト概要

矢比べ(Yakurabe): ダーツの「セッティング」(バレル/シャフト/フライト/チップの組み合わせ)を
ユーザー同士で共有・閲覧できるWebアプリ。

主な機能:
- セッティングの一覧・詳細閲覧(一覧は未ログインでも閲覧可・新着順。/settings は1ページ12件のページネーション(?page=N、範囲外は補正)。一覧カードから詳細ページへのリンクは作らない)
  - /settings の検索: 名前(タイトルの部分一致。LIKE の `%` と `_` はエスケープする)・対象レベル・合計価格・重量(バレル重量)・メーカー(バレルのメーカーのみ)で絞り込む。
    条件は URL のクエリ(`q` / `level` / `price` / `weight` / `maker`)と同期し、ページを移っても残る。合計価格と重量は決められた区切りから選ぶ。
    合計価格は保存しないため、範囲に入るセッティングの id を Repository の生 SQL で先に取得してから絞り込む
  - 合計価格と重量の区切りは `src/schemas/setting-search-range.ts` に置き、Zod の検証と画面の選択肢の両方をここから作る(区切りを変えるときはここだけ直す)
  - 検索フォームは素の `<form method="get">` + `router.push` で送り、空の項目は外す(ページ全体を読み込み直すと比較の選択(Zustand)が消えるため)
  - /settings の並び順: 新着順(既定。URL に `sort` を付けない)と人気順(`?sort=popular`。お気に入りの件数が多い順 → 新着順)。不正な値は新着順にする。
    検索条件とページ送りは並び順を引き継ぐ
- セッティングの新規登録・編集・削除(バレル/シャフト/フライト/チップを選択、重量はバレル重量をそのまま表示、合計価格は保存せず取得時にServiceで計算(シャフトがnullならシャフト分は加算しない)、画像1枚・任意(未設定時はDartMarkを表示)、特徴・使用感は任意)
- セッティング詳細画面内での商品情報表示(モーダル/アコーディオンで展開。独立した商品詳細ページ・商品一覧ページは無い。購入ボタン(`hiveUrl`)はこのモーダル/アコーディオン内に実装する)
- セッティング編集(投稿者本人のみ。マイページの編集ボタンから`/settings/[id]/edit`へ遷移し、登録と同じフォームで全項目を置き換える。画像は新しい画像を選んだら差し替える。外す操作はない)
- セッティング比較(`/compare?ids=a,b`。未ログインでも閲覧可。/settings の一覧で2件選び、画面下部のバーから比較ページへ移動する。選択は Zustand で保持し、リロードで消える。差は B − A で、重量はバレル重量で比べる)
- お気に入り(ログインユーザーが /settings の一覧カードのハートで登録・解除する。カードに件数を表示する。自分の投稿は登録できない。
  未ログインで押すとログインを案内する Dialog を開き、ログイン後は元のページ(クエリ込み)に戻る。ログイン後の遷移先は外部の URL を受け付けない)
- マイページ(自分の投稿一覧と、お気に入りの一覧(`/mypage?tab=favorites`。登録の新しい順・全件表示)をタブで切り替える。お気に入りのタブで外したカードは、次に開いたときに消える)

### MVPスコープ外(Phase 2以降に対応予定)

以下は初回リリースでは実装しない。関連コードを勝手に実装しないこと。
MVPの期日(paizaBランク対策と並行するための開発期間短縮)を優先するための一時的な除外であり、
リリース後に時間の余裕ができた場合や転職活動期間中に、ポートフォリオの見せ場として追加実装する
可能性がある。ただし現時点では着手しない。

- 評価・レビュー(星評価)機能 ※UI上の星評価・レビュー件数表示も含めて実装しない(schemaにratingAvg/ratingCountは無い)
- OAuthログイン(Google/Apple) ※メール+パスワードのみ対応
- フォロー/フォロワー機能
- プロフィール編集機能 ※新規登録時に入力した情報を表示するのみで、変更UIは実装しない
- `Tag`(アピールポイント) ※スキーマから削除済み。セッティングの特徴は任意の「特徴・使用感」(`Setting.description`)の自由記述で表現する
  - 対象レベルは、当初の `RecommendedLevel`(おすすめレベル)ではなく `Setting.level`(enum `SettingLevel`: 初心者向け/中級者向け/上級者向け、任意)として追加済み。/settings の検索で level による絞り込みができる
- 複数画像アップロード ※1商品/1セッティングにつき画像1枚のみ(商品は必須、セッティングは任意)
- 商品(バレル/シャフト/フライト/チップ)の独立した詳細ページ・一覧ページ ※商品情報はセッティング詳細画面内のモーダル/アコーディオンで表示する。`/products/[id]`のような専用ルートは作らない
- 「この商品を使った他のセッティング一覧」機能 ※商品detailページが無いため、その遷移先も無し。将来的に商品ページを復活させる場合に合わせて検討する
- パスワードリセット機能 ※一旦保留(メール送信基盤(SMTP/SES)はメール認証で整備済み)

## 用語の定義

- **Setting / セッティング**: ダーツの機材(バレル/シャフト/フライト/チップ)の組み合わせのこと。
  アプリやアカウントの「設定」ではない
- 日本語では必ず「セッティング」と書き、「設定」とは書かない(コメント・画面の文言・コミットメッセージ・PRのすべて)
  - 「環境変数の設定」「画像が未設定」のように、ダーツのセッティング以外の意味で「設定」を使うのは問題ない
- **マイページ**(`/mypage`): 自分が投稿したセッティングと、自分のお気に入りの一覧ページ。アカウント設定やプロフィール編集のページではない

## 技術スタック

| 分類 | 技術 |
|---|---|
| フレームワーク | Next.js (App Router, API Routes) |
| UI | React, Tailwind CSS, shadcn/ui |
| 状態管理(クライアント) | Zustand |
| フォーム | ログイン・新規登録は React Hook Form + Zod。セッティング登録は useActionState + Server Action(検証は Server 側の Zod) |
| データフェッチ | TanStack Query (React Query) |
| DB | MySQL |
| ORM | Prisma |
| 認証 | NextAuth.js (Credentials Provider、メール+パスワードのみ。MVPではOAuthは未対応) |

## アーキテクチャ: レイヤードアーキテクチャ

サーバーサイドは以下の3層に分離する。**層を飛び越えた呼び出しは禁止**
(例: ControllerからRepositoryを直接呼ばない)。

```
Controller (API Route / Server Action)
    ↓ 呼び出す
Service (ビジネスロジック)
    ↓ 呼び出す
Repository (Prismaを直接操作するのはここだけ)
```

### 各層の責務

- **Controller** (`src/app/api/**/route.ts`)
  - リクエストのパース、バリデーション結果の受け取り、レスポンス整形(status code含む)のみ担当
  - ビジネスロジックを書かない。Serviceを呼び出すだけ
  - 例外をキャッチしてHTTPステータスに変換する
  - 例外: 商品マスタ(バレル/シャフト/フライト/チップ)の一覧取得と、セッティング一覧(新着一覧・マイページの自分の投稿・/settings の検索)の取得、
    マイページのお気に入り一覧(`SettingService.listFavorites`)の取得、
    一覧の検索フォームで使うバレルのメーカーの選択肢(`BarrelService.listMakers`)の取得、
    比較ページ(`/compare`)での比較するセッティング2件の取得は、
    Server Component から Service を直接呼ぶ(route.ts と Controller を経由しない)

- **Server Action** (`src/app/**/actions.ts`)
  - `Action → Controller → Service` の構成にする。ActionからServiceやRepositoryを直接呼ばない
  - Actionは`FormData`から値を取り出してControllerに渡し、戻り値に応じて`redirect()`等を行うだけにする
  - Zodによる検証と、独自エラークラスから画面向けの結果への変換はController
    (`src/server/controllers/*.controller.ts`)で行う
    (例: `EmailVerificationController.verify` が `"success" | "expired" | "invalid"` を返す)
  - `redirect()`は例外で遷移を実現するため、try/catchの中で呼ばない
  - 例外: NextAuthの`signIn` / `signOut`を呼ぶだけのAction(例: ヘッダーのログアウト)は、
    検証やビジネスロジックを持たないためControllerを挟まなくてよい

- **Service** (`src/server/services/*.service.ts`)
  - ビジネスロジック本体(例: セッティングの合計価格の計算。合計価格は保存せず、取得時に算出する)
  - 複数のRepositoryを組み合わせる処理はここに書く
  - Prisma Clientを直接importしない。必ずRepository経由でデータアクセスする

- **Repository** (`src/server/repositories/*.repository.ts`)
  - Prisma Clientを直接操作するのはこの層のみ
  - 単純なCRUDメソッドを提供する(findById, findMany, create, update, delete等)
  - 複数テーブルの整合性が必要な更新は、Repository内でトランザクション(`$transaction`)を使ってよい
  - ビジネスロジックを書かない

### ディレクトリ構成

```
src/
  app/
    (main)/                     # ヘッダー付きページ (トップ, 一覧, 詳細など)
      mypage/                   # マイページ配下 (ヘッダーを付けるため (main) に含める。URLは /mypage)
    login/ register/ verify/    # 認証関連ページ (ヘッダー無し。app直下に置く)
    api/
      settings/[id]/route.ts
      ...
  server/
    controllers/                # Controllerロジックを分離する場合はここに置き、
                                 # route.tsからは呼び出すだけにする
    services/                   # 商品(barrel/shaft/flight/tip)はAPIを持たない。商品一覧は
                                 # Server Componentから Service(listAll) を直接呼んで取得する
                                 # (検索フォームのメーカーの選択肢も BarrelService.listMakers を直接呼ぶ)
      barrel.service.ts
      shaft.service.ts
      flight.service.ts
      tip.service.ts
      setting.service.ts
      favorite.service.ts
      user.service.ts
    repositories/
      barrel.repository.ts
      shaft.repository.ts
      flight.repository.ts
      tip.repository.ts
      setting.repository.ts
      favorite.repository.ts
      user.repository.ts
    dto/                        # Service/Controller間でやり取りする型定義
    storage/                    # 画像の保存先(本番: S3 / 開発: S3Mock)。mail/ と同じ構成で、
                                 # Service から getObjectStorage() 経由で使う(Controller から直接呼ばない)
      object-storage.ts         # 保存先の抽象(署名付き POST の発行・先頭バイトの確認・保存(Seed 専用)・削除)
      s3-object-storage.ts      # S3 での実装
      storage-config.ts         # 環境変数(S3_*)の検証
      get-object-storage.ts     # 環境変数から実装を選んで返す(シングルトン)
  components/
    ui/                         # shadcn生成コンポーネント(基本編集しない)
    common/                     # 汎用コンポーネント(Header, Footer, Pagination等)
    features/
      setting/                  # セッティング関連コンポーネント
      product/                  # 商品情報モーダル/アコーディオン(独立ページ用ではない)
      user/
  stores/                       # Zustandストア(本当にグローバル状態が必要な場合のみ)
  schemas/                      # Zodスキーマ (フォームバリデーション、API入出力の両方で使う)
  lib/
    prisma.ts                   # PrismaClientのシングルトン
    utils.ts
  types/
prisma/
  schema.prisma
  seed.ts
```

### コンポーネントの配置
- `components/common/` … 複数ページで使う共通部品(ヘッダー、DartMark など)
- `components/features/<ドメイン>/` … ドメイン単位で再利用する部品(例: `setting/setting-card.tsx`)
- `components/features/<ページ>/` … 特定ページ専用のUI(例: `top/hero-section.tsx`)
- `mocks/` … Service層実装前の仮データ。実装後に削除する

## 命名規則

- ファイル名: kebab-case (例: `setting-card.tsx`)、ただしコンポーネント本体はPascalCaseでexport
- Service/Repositoryのクラス(または関数群): `対象名 + Service` / `対象名 + Repository`
  (例: `SettingService`, `SettingRepository`)
- Zodスキーマ: `対象名 + Schema` (例: `createSettingSchema`)
- React Queryのquery key: 配列形式で階層化する (例: `['settings', 'list', filters]`, `['settings', 'detail', id]`)

## コーディング規約

- TypeScriptの`any`禁止。型が不明な場合は`unknown`にして絞り込む
- APIのレスポンス型・リクエスト型はZodスキーマから`z.infer`で生成し、フロントとサーバーで型を再利用する
- Prismaのモデル型をそのままフロントに返さない。Serviceで必要なフィールドのみのDTOに変換してから返す
- 日付は基本的にISO文字列でやり取りする
- エラーハンドリング:
  - Repository層: Prismaのエラーはそのままthrowしてよい
  - Service層: ビジネスルール違反は独自のエラークラス(例: `NotFoundError`, `ValidationError`)をthrowする
  - Controller層: 独自エラークラスをcatchしてHTTPステータスにマッピングする
- セッティング登録フォームでのバレル/シャフト/フライト/チップ選択は、MVPではネイティブの
  `<select>`(プルダウン)を使う。商品の全件は親のServer Componentからpropsで受け取る
  - 商品が増えたら、名前で絞り込める検索付きセレクト(shadcnの`Command` + `Popover`による
    Comboboxパターン)に移す(11月以降)。移すときは入力に応じて画面側だけで絞り込み
    (検索のたびにサーバーへ問い合わせない)、候補が0件の場合は「該当する商品が見つかりません」とだけ表示する
  - 商品追加のリクエスト機能や他の代替手段は用意しない(商品はマスタデータとして運営側でのみ追加する)
- `<select>`を含むフォームでは、Server Actionを`<form action>`に直接渡さない。React 19 が
  Actionの完了後にフォームをリセットし、selectの選択が先頭のoptionに戻るため。
  `onSubmit`で`preventDefault()`し、`startTransition`の中から`useActionState`のactionを呼ぶ
  (例: `components/features/setting/setting-form.tsx`)

## 実装時の進め方(重要)

1. 商品マスタ(シャフト/フライト/チップ)を追加するときは、既存のバレルのパターン
   (Repository(`findAll`)・Service(`listAll` と Seed 用の `create`))を踏襲すること。
   route.ts と Controller は作らない。独自の構成を勝手に作らない
2. Prismaスキーマを変更する場合は、変更内容を先に提示してから
   `npx prisma migrate dev --name <変更内容>` を実行すること。人間の確認なしに勝手に
   マイグレーションを実行しない
3. 大きめの機能(例: セッティング登録フォーム全体)を実装する前に、まず実装方針(関わる
   ファイル一覧、データフロー)を箇条書きで提示し、確認を取ってから実装に入ること
4. 1つのタスクは1機能・1画面単位程度に留める。複数機能にまたがる大規模な変更を一度に
   行わない

## コマンド

```bash
npm run dev              # 開発サーバー起動
npm run build             # ビルド
npx prisma migrate dev    # マイグレーション実行(開発環境)
npx prisma studio         # DBをGUIで確認
npx prisma db seed        # シードデータ投入
npm run lint               # ESLint
npm run typecheck          # tsc --noEmit
```

## やってはいけないこと

- Controller層でPrisma Clientを直接importする
- Service層のロジックが薄いからといってRepositoryを飛ばしてController→Prismaを直接呼ぶ
- shadcnの`components/ui`配下のファイルを直接改変する(必要ならラップする別コンポーネントを作る)
- 確認なしにPrismaスキーマのフィールド削除・型変更を含むマイグレーションを実行する
- 確認なしにDocker全体に影響する操作(`docker volume prune` / `docker system prune` / `docker compose down -v` など)を実行する。
  ほかのプロジェクトのボリューム(prune)や、このリポジトリの DB のデータ(down -v)が消えるため、実行前に必ず確認を取る
