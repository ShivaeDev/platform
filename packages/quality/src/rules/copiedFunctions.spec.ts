import { duplicateFunction } from "#rules/duplicateFunction.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const TOTAL = `export function total(lines: readonly Line[], discount = 0) {
	const sum = lines.reduce((before, line) => before + line.price * line.count, 0);
	return sum > 100 ? sum - discount : sum;
}
`;

const SHOP = {
	"package.json": JSON.stringify({ name: "shop", private: true, workspaces: ["packages/*"] }),
	"packages/orders/package.json": JSON.stringify({ name: "@shop/orders" }),
	"packages/orders/src/invoice.ts": TOTAL,
	"packages/orders/src/receipt.ts": `// A receipt was written later, with its own names.
const due = (rows: readonly Row[], rebate = 0) => { // reported: Repeats the function at packages/orders/src/invoice.ts:1
	const whole = rows.reduce((soFar, row) => soFar + row.price * row.count, 0);
	// Small orders get no rebate.
	return whole > 100 ? whole - rebate : whole;
};
export const receipt = (rows: readonly Row[]) => ({ due: due(rows) });
`,
	"packages/orders/src/refund.ts": `export function refund(lines: readonly Line[], discount = 0) {
	const sum = lines.reduce((before, line) => before + line.price * line.returned, 0);
	return sum > 100 ? sum - discount : sum;
}
export function report({ paid }: Order, note: string) {
	return { paid, text: [note, paid, "was paid by", note, "on", paid, "for", note, "at", paid, note].join(" ") };
}
`,
	"packages/orders/src/server/migrations/0002_totals.ts": TOTAL,
	"packages/orders/src/sorting.ts": "export const sorted = lines.toSorted((left, right) => left.price - right.price);\n",
	"packages/orders/src/summary.ts": `export const ordered = rows.toSorted((left, right) => left.price - right.price);
export function report({ open }: Order, note: string) {
	return { open, text: [note, open, "was paid by", note, "on", open, "for", note, "at", open, note].join(" ") };
}
`,
	"packages/stock/package.json": JSON.stringify({ name: "@shop/stock" }),
	"packages/stock/src/total.ts": TOTAL,
};

ruleStory.it(
	"a function that another file of its package holds is reported with that place, also under other names, but not a short one, one that differs, a migration's or another package's",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(duplicateFunction);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
