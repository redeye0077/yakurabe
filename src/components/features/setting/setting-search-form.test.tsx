// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SettingSearchForm } from "@/components/features/setting/setting-search-form";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
    useRouter: () => ({ push: pushMock }),
}));

const makers = ["COSMO DARTS", "TARGET", "TRiNiDAD"];

beforeEach(() => {
    vi.clearAllMocks();
});

// select の選択肢を [value, 表示名] の配列で返す
function optionsOf(label: string): [string, string][] {
    return within(screen.getByLabelText(label))
        .getAllByRole("option")
        .map((option) => [(option as HTMLOptionElement).value, option.textContent ?? ""]);
}

describe("SettingSearchForm", () => {
    it("5つの項目が、それぞれのラベル名で入力欄に関連付けられている", () => {
        render(<SettingSearchForm search={{}} sort="latest" makers={makers} />);

        expect(screen.getByLabelText("名前")).toHaveAttribute("name", "q");
        expect(screen.getByLabelText("対象レベル")).toHaveAttribute("name", "level");
        expect(screen.getByLabelText("合計価格")).toHaveAttribute("name", "price");
        expect(screen.getByLabelText("重量")).toHaveAttribute("name", "weight");
        expect(screen.getByLabelText("メーカー(バレルのみ)")).toHaveAttribute("name", "maker");
    });

    it("GET で /settings に送るフォームで、page の入力欄を持たない", () => {
        render(<SettingSearchForm search={{}} sort="latest" makers={makers} />);

        const form = screen.getByRole("search");
        expect(form).toHaveAttribute("action", "/settings");
        expect(form).toHaveAttribute("method", "get");
        expect(form.querySelector('[name="page"]')).toBeNull();
    });

    it("名前は50文字まで入力できる", () => {
        render(<SettingSearchForm search={{}} sort="latest" makers={makers} />);

        expect(screen.getByLabelText("名前")).toHaveAttribute("maxLength", "50");
    });

    it("選択肢は先頭が「指定なし」(値は空)で、区切りの定数の順に表示名で並ぶ", () => {
        render(<SettingSearchForm search={{}} sort="latest" makers={makers} />);

        expect(optionsOf("対象レベル")).toEqual([
            ["", "指定なし"],
            ["BEGINNER", "初心者向け"],
            ["INTERMEDIATE", "中級者向け"],
            ["ADVANCED", "上級者向け"],
        ]);
        expect(optionsOf("合計価格")).toEqual([
            ["", "指定なし"],
            ["0-10000", "1万円未満"],
            ["10000-15000", "1万〜1.5万円"],
            ["15000-20000", "1.5万〜2万円"],
            ["20000-25000", "2万〜2.5万円"],
            ["25000-", "2.5万円以上"],
        ]);
        expect(optionsOf("重量")).toEqual([
            ["", "指定なし"],
            ["0-18", "18g未満"],
            ["18-19", "18g台"],
            ["19-20", "19g台"],
            ["20-", "20g以上"],
        ]);
        expect(optionsOf("メーカー(バレルのみ)")).toEqual([
            ["", "指定なし"],
            ["COSMO DARTS", "COSMO DARTS"],
            ["TARGET", "TARGET"],
            ["TRiNiDAD", "TRiNiDAD"],
        ]);
    });

    it("今の検索条件を初期値にする", () => {
        render(
            <SettingSearchForm
                search={{ q: "テスト", level: "ADVANCED", price: "25000-", weight: "18-19", maker: "TRiNiDAD" }}
                sort="latest"
                makers={makers}
            />,
        );

        expect(screen.getByLabelText("名前")).toHaveValue("テスト");
        expect(screen.getByLabelText("対象レベル")).toHaveValue("ADVANCED");
        expect(screen.getByLabelText("合計価格")).toHaveValue("25000-");
        expect(screen.getByLabelText("重量")).toHaveValue("18-19");
        expect(screen.getByLabelText("メーカー(バレルのみ)")).toHaveValue("TRiNiDAD");
    });

    it("条件が無ければ、すべての項目が空(指定なし)になる", () => {
        render(<SettingSearchForm search={{}} sort="latest" makers={makers} />);

        expect(screen.getByLabelText("名前")).toHaveValue("");
        for (const label of ["対象レベル", "合計価格", "重量", "メーカー(バレルのみ)"]) {
            expect(screen.getByLabelText(label)).toHaveValue("");
        }
    });

    it("送信すると、入力のある項目だけを付けた URL に移動する(page は付けない)", async () => {
        const user = userEvent.setup();
        render(<SettingSearchForm search={{}} sort="latest" makers={makers} />);

        await user.type(screen.getByLabelText("名前"), "ハード 20g");
        await user.selectOptions(screen.getByLabelText("合計価格"), "10000-15000");
        await user.selectOptions(screen.getByLabelText("メーカー(バレルのみ)"), "COSMO DARTS");
        await user.click(screen.getByRole("button", { name: "検索" }));

        expect(pushMock).toHaveBeenCalledTimes(1);
        expect(pushMock).toHaveBeenCalledWith("/settings?q=%E3%83%8F%E3%83%BC%E3%83%89+20g&price=10000-15000&maker=COSMO+DARTS");
    });

    it("名前は前後の空白(全角を含む)を除いて URL に付け、途中の空白は残す", async () => {
        const user = userEvent.setup();
        render(<SettingSearchForm search={{}} sort="latest" makers={makers} />);

        await user.type(screen.getByLabelText("名前"), "　 ハード 20g 　");
        await user.click(screen.getByRole("button", { name: "検索" }));

        expect(pushMock).toHaveBeenCalledWith("/settings?q=%E3%83%8F%E3%83%BC%E3%83%89+20g");
    });

    it("すべて空(名前が空白だけを含む)で送信すると、条件の無い /settings に移動する", async () => {
        const user = userEvent.setup();
        render(<SettingSearchForm search={{}} sort="latest" makers={makers} />);

        await user.type(screen.getByLabelText("名前"), "　 ");
        await user.click(screen.getByRole("button", { name: "検索" }));

        expect(pushMock).toHaveBeenCalledWith("/settings");
    });

    it("検索条件が変わると、入力欄を新しい条件の値に作り直す(条件をクリアで古い入力が残らない)", async () => {
        const user = userEvent.setup();
        const { rerender } = render(
            <SettingSearchForm search={{ q: "テスト", level: "BEGINNER" }} sort="latest" makers={makers} />,
        );
        await user.clear(screen.getByLabelText("名前"));
        await user.type(screen.getByLabelText("名前"), "送信していない入力");

        rerender(<SettingSearchForm search={{}} sort="latest" makers={makers} />);

        expect(screen.getByLabelText("名前")).toHaveValue("");
        expect(screen.getByLabelText("対象レベル")).toHaveValue("");
    });

    it("条件なしで入力してから「条件をクリア」を押すと、入力欄が空(指定なし)に戻る", async () => {
        const user = userEvent.setup();
        render(<SettingSearchForm search={{}} sort="latest" makers={makers} />);
        await user.type(screen.getByLabelText("名前"), "入力途中");
        await user.selectOptions(screen.getByLabelText("重量"), "19-20");

        await user.click(screen.getByRole("link", { name: "条件をクリア" }));

        expect(screen.getByLabelText("名前")).toHaveValue("");
        expect(screen.getByLabelText("重量")).toHaveValue("");
    });

    it("「条件をクリア」を常に表示し、リンク先は条件の無い /settings にする", () => {
        render(<SettingSearchForm search={{}} sort="latest" makers={makers} />);

        expect(screen.getByRole("link", { name: "条件をクリア" })).toHaveAttribute("href", "/settings");
    });

    describe("並び順", () => {
        it("新着順(既定)のときは sort の入力欄を持たない", () => {
            render(<SettingSearchForm search={{}} sort="latest" makers={makers} />);

            expect(screen.getByRole("search").querySelector('[name="sort"]')).toBeNull();
        });

        it("人気順のときは sort を引き継いで送信する", async () => {
            const user = userEvent.setup();
            render(<SettingSearchForm search={{}} sort="popular" makers={makers} />);

            await user.selectOptions(screen.getByLabelText("対象レベル"), "BEGINNER");
            await user.click(screen.getByRole("button", { name: "検索" }));

            expect(pushMock).toHaveBeenCalledWith("/settings?sort=popular&level=BEGINNER");
        });

        it("人気順のときは、すべて空で送信しても sort だけは残す", async () => {
            const user = userEvent.setup();
            render(<SettingSearchForm search={{}} sort="popular" makers={makers} />);

            await user.click(screen.getByRole("button", { name: "検索" }));

            expect(pushMock).toHaveBeenCalledWith("/settings?sort=popular");
        });

        it("人気順のときの「条件をクリア」は、sort だけを残した URL にする", () => {
            render(<SettingSearchForm search={{ q: "テスト" }} sort="popular" makers={makers} />);

            expect(screen.getByRole("link", { name: "条件をクリア" })).toHaveAttribute("href", "/settings?sort=popular");
        });
    });
});
