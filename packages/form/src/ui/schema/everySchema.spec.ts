import { Equal } from "effect";
import { expect } from "vitest";
import { typedAgain } from "#test/moments/anyForm.ts";
import { moments } from "#test/moments/moments.ts";
import { throughJson } from "#test/moments/throughJson.ts";
import { fromKept, toKept } from "#ui/drafts/kept.ts";
import { keyOf, rowsIn } from "#ui/schema/rows.ts";
import { addedRow, removedRow } from "#ui/state/rowEdits.ts";

moments.it("for any schema, a record that nobody changes is sent as it came", [], function* ({ anyForm }) {
	const failure = yield* anyForm((form) => {
		const { props, row, rules, state } = form;
		const { input, wrong } = rules.reading(state, props);
		return Object.keys(wrong).length === 0 && Equal.equals(input, row);
	});
	expect(failure).toBeUndefined();
});

moments.it("for any schema, typing again what stands there changes nothing", [], function* ({ anyForm }) {
	const failure = yield* anyForm((form) => {
		const { props, row, rules } = form;
		const again = typedAgain(form);
		const { input } = rules.reading(again, props);
		return Equal.equals(input, row);
	});
	expect(failure).toBeUndefined();
});

moments.it("for any schema, a reload changes nothing", [], function* ({ anyForm }) {
	const failure = yield* anyForm((form) => {
		const { props, rules } = form;
		const again = typedAgain(form);
		const kept = { ...again, typed: fromKept(rules.plan, throughJson(toKept(rules.plan, again.typed))) };
		return Equal.equals(rules.reading(kept, props), rules.reading(again, props));
	});
	expect(failure).toBeUndefined();
});

moments.it("for any schema, a row added to each list and removed again leaves the record as it was", [], function* ({ anyForm }) {
	const failure = yield* anyForm((form) => {
		const { props, row, rules, state } = form;
		const { drafts } = rules.reading(state, props);
		const lists = Object.keys(drafts).filter((path) => rowsIn(drafts[path]).length > 0);
		const after = lists.reduce((now, path) => {
			const added = addedRow(rules, now, props, path);
			const last = rowsIn(rules.reading(added, props).drafts[path]).at(-1);
			return last === undefined ? now : removedRow(rules, added, props, { key: keyOf(last), path });
		}, state);
		return Equal.equals(rules.reading(after, props).input, row);
	});
	expect(failure).toBeUndefined();
});

moments.it("for any schema, the form knows of each field whether it holds one of a kind", [], function* ({ anyForm }) {
	const failure = yield* anyForm(({ leaves }) => Equal.equals(leaves.planned, leaves.said));
	expect(failure).toBeUndefined();
});
