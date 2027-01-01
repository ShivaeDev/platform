import { Arbitrary, Effect, Schema } from "effect";
import { expect, it } from "vitest";
import { found } from "#finding/found.ts";
import { inOrder as rowsInOrder } from "#sorting/inOrder.ts";
import { moved } from "#sorting/moved.ts";

const Rows = Schema.Struct({
	after: Schema.UniqueArray(Schema.Literals(["a", "b", "c", "d", "e", "f"])),
	before: Schema.UniqueArray(Schema.Literals(["a", "b", "c", "d", "e", "f"])),
	from: Schema.Int,
	to: Schema.Int,
});
const Letters = Schema.Array(Schema.Literals(["a", "b", "é", "e", "-", " ", "1"]));
const Finding = Schema.Struct({
	items: Schema.Array(Schema.Struct({ label: Letters, more: Letters })),
	more: Letters,
	typed: Letters,
});

function holds<S extends Schema.Constraint>(given: S, law: (given: S["Type"]) => boolean) {
	const checked = Effect.runSync(Arbitrary.checkEffect(Arbitrary.schema(given), law, { runs: 5000 }));
	expect(Arbitrary.formatCheckFailure(checked)).toBeUndefined();
}
function same(one: readonly unknown[], other: readonly unknown[]) {
	return one.length === other.length && one.every((each, at) => each === other[at]);
}
function inOrder(ids: readonly string[], order: readonly string[]) {
	return rowsInOrder(
		ids.map((id) => ({ id })),
		order,
	).map(({ id }) => id);
}
function place(at: number, rows: readonly unknown[]) {
	return Math.abs(at) % rows.length;
}

it("an order holds every row of the page once and no other", () => {
	holds(Rows, ({ after, before }) => same(inOrder(after, before).toSorted(), after.toSorted()));
});
it("putting rows in order twice changes nothing more", () => {
	holds(Rows, ({ after, before }) => same(inOrder(after, inOrder(after, before)), inOrder(after, before)));
});
it("rows that somebody put in order stay so while others come and go", () => {
	holds(Rows, ({ after, before }) => {
		const shown = inOrder(after, before);
		return same(
			shown.filter((id) => before.some((each) => each === id)),
			before.filter((id) => after.includes(id)),
		);
	});
});
it("a row that came stands right behind the one it follows on the page", () => {
	holds(Rows, ({ after, before }) => {
		const shown = inOrder(after, before);
		return after.every((id, at) => before.includes(id) || shown[shown.indexOf(id) - 1] === after[at - 1]);
	});
});
it("a move and its reverse cancel", () => {
	holds(Rows, ({ before, from, to }) => {
		const [here, there] = [place(from, before), place(to, before)];
		return before.length === 0 || same(moved(moved(before, here, there), there, here), before);
	});
});

function plain(text: string) {
	return text.replaceAll(/[- ]/gu, "").replaceAll("é", "e");
}
function read({ items, more, typed }: typeof Finding.Type) {
	return { items: items.map((item) => ({ label: item.label.join(""), more: item.more.join("") })), more: more.join(""), typed: typed.join("") };
}
it("finding gives each item at most once and invents none", () => {
	holds(Finding, (given) => {
		const { items, typed } = read(given);
		const hits = found(items, typed);
		return new Set(hits).size === hits.length && hits.every((hit) => items.includes(hit));
	});
});
it("typing more never brings more", () => {
	holds(Finding, (given) => {
		const { items, more, typed } = read(given);
		const before = found(items, typed);
		return found(items, typed + more).every((hit) => before.includes(hit));
	});
});
it("an item is found by its own words", () => {
	holds(Finding, (given) => {
		const { items } = read(given);
		return items.every((item) => found(items, item.label).includes(item) && found(items, `${item.more} ${item.label}`).includes(item));
	});
});
it("each typed word stands in the name or in what is beside it", () => {
	holds(Finding, (given) => {
		const { items, typed } = read(given);
		return found(items, typed).every(({ label, more }) =>
			typed.split(" ").every((word) => [label, more].some((part) => plain(part).includes(plain(word)))),
		);
	});
});
it("who types a whole name finds what is called that first", () => {
	holds(Finding, (given) => {
		const { items } = read(given);
		return items.every(({ label }) => {
			const [hit] = found(items, label);
			return plain(label) === "" || (hit !== undefined && [hit.label, hit.more].some((part) => plain(part) === plain(label)));
		});
	});
});
