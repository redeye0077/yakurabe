"use client";

import { useRef, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DEFAULT_SETTING_LIST_SORT,
  SETTINGS_LIST_PATH,
  type SettingListSearch,
  type SettingListSort,
} from "@/schemas/setting-list-query";
import { SETTING_LEVELS, SETTING_LEVEL_LABELS } from "@/schemas/setting-level";
import {
  SETTING_PRICE_RANGES,
  SETTING_PRICE_RANGE_KEYS,
  SETTING_WEIGHT_RANGES,
  SETTING_WEIGHT_RANGE_KEYS,
} from "@/schemas/setting-search-range";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type SettingSearchFormProps = {
  // 今の検索条件(URL から取り出したもの)。入力欄の初期値にする
  search: SettingListSearch;
  // 今の並び順。検索しても並び順が変わらないよう、送信と「条件をクリア」で引き継ぐ
  sort: SettingListSort;
  // メーカー(バレルのメーカー)の選択肢。この順で並べる
  makers: string[];
};

type SearchField = keyof SettingListSearch;

// 名前(q)の入力の上限。サーバーは長さを制限しない(長すぎる語はそのまま探して0件にする)
export const SETTING_SEARCH_Q_MAX_LENGTH = 50;

const labelClass = "text-[13px] font-medium text-[#3A392F]";
const controlClass =
  "h-[46px] w-full rounded-[10px] border border-brand-border bg-white px-3.5 text-[15px] text-brand-ink outline-none focus-visible:border-brand-brass focus-visible:ring-[3px] focus-visible:ring-brand-brass/25";

// 項目ごとの id。label の htmlFor で使う
const fieldId = (field: SearchField) => `setting-search-${field}`;

/**
 * 今の条件から作るフォームの key。条件が変わるとフォームを作り直し、入力欄を新しい初期値にする。
 * (「条件をクリア」や戻る・進むはページを読み込み直さないため、key が無いと古い入力が残る)
 * 項目の順を決めて並べ、undefined は "" にする
 */
function buildFormKey(search: SettingListSearch): string {
  return JSON.stringify([search.q, search.level, search.price, search.weight, search.maker].map((v) => v ?? ""));
}

/**
 * 一覧の検索フォーム。GET で /settings に送る(page を付けないので1ページ目に戻る)。
 * JS が有効なら、空の項目を外した URL へ router.push で移動する(ページ全体を読み込み直さず、比較の選択が残る)。
 * JS が無効なら通常の GET で送られ、空の項目も URL に付く(サーバーが条件なしとして扱う)
 */
export function SettingSearchForm({ search, sort, makers }: SettingSearchFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  // 並び順が既定(新着順)でなければ、hidden の入力で送信に含める。既定なら URL に付けない
  const keepsSort = sort !== DEFAULT_SETTING_LIST_SORT;
  const clearHref = keepsSort ? `${SETTINGS_LIST_PATH}?${new URLSearchParams({ sort })}` : SETTINGS_LIST_PATH;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value !== "string") {
        continue;
      }
      // 前後の空白(全角を含む)を除いてから付ける。空と空白だけの値は条件なしなので URL に付けない。
      // サーバーも trim する(JS が無効なときや URL を手で書いたときのため)
      const trimmed = value.trim();
      if (trimmed !== "") {
        params.append(name, trimmed);
      }
    }
    const query = params.toString();
    router.push(query === "" ? SETTINGS_LIST_PATH : `${SETTINGS_LIST_PATH}?${query}`);
  }

  return (
    <form
      ref={formRef}
      key={buildFormKey(search)}
      action={SETTINGS_LIST_PATH}
      method="get"
      role="search"
      onSubmit={handleSubmit}
      className="flex flex-col gap-4"
    >
      {keepsSort && <input type="hidden" name="sort" value={sort} />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor={fieldId("q")} className={labelClass}>
            名前
          </Label>
          <input
            id={fieldId("q")}
            name="q"
            type="search"
            maxLength={SETTING_SEARCH_Q_MAX_LENGTH}
            defaultValue={search.q ?? ""}
            className={controlClass}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={fieldId("level")} className={labelClass}>
            対象レベル
          </Label>
          <select id={fieldId("level")} name="level" defaultValue={search.level ?? ""} className={controlClass}>
            <option value="">指定なし</option>
            {SETTING_LEVELS.map((level) => (
              <option key={level} value={level}>
                {SETTING_LEVEL_LABELS[level]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={fieldId("price")} className={labelClass}>
            合計価格
          </Label>
          <select id={fieldId("price")} name="price" defaultValue={search.price ?? ""} className={controlClass}>
            <option value="">指定なし</option>
            {SETTING_PRICE_RANGE_KEYS.map((key) => (
              <option key={key} value={key}>
                {SETTING_PRICE_RANGES[key].label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={fieldId("weight")} className={labelClass}>
            重量
          </Label>
          <select id={fieldId("weight")} name="weight" defaultValue={search.weight ?? ""} className={controlClass}>
            <option value="">指定なし</option>
            {SETTING_WEIGHT_RANGE_KEYS.map((key) => (
              <option key={key} value={key}>
                {SETTING_WEIGHT_RANGES[key].label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={fieldId("maker")} className={labelClass}>
            メーカー(バレルのみ)
          </Label>
          {/* 選択肢に無いメーカーが URL にあると「指定なし」と表示される。送信するとその条件は外れる */}
          <select id={fieldId("maker")} name="maker" defaultValue={search.maker ?? ""} className={controlClass}>
            <option value="">指定なし</option>
            {makers.map((maker) => (
              <option key={maker} value={maker}>
                {maker}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Button type="submit" className="h-[42px] px-6">
          検索
        </Button>
        {/* 条件なしの一覧では key が変わらず作り直されないため、入力途中の値を reset() で初期値(空)に戻す。並び順は引き継ぐ */}
        <Link
          href={clearHref}
          onClick={() => formRef.current?.reset()}
          className="text-[14px] text-brand-ink underline underline-offset-4"
        >
          条件をクリア
        </Link>
      </div>
    </form>
  );
}
