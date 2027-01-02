import { Equal } from "effect";
import { expect } from "vitest";
import { named, placesIn, typedAgain } from "#test/moments/anyForm.ts";
import { moments } from "#test/moments/moments.ts";
import { throughJson } from "#test/moments/throughJson.ts";
import { fromKept, toKept } from "#ui/drafts/kept.ts";
import { keyOf, rowsIn } from "#ui/schema/rows.ts";
import { typedAs } from "#ui/schema/typedAs.ts";
import { addedRow, removedRow } from "#ui/state/rowEdits.ts";
import { save, saved } from "#ui/state/saving.ts";

moments.it("for any schema, a record that nobody changes is sent as it came", [], function* ({ anyForm }) {
	const failure = yield* anyForm((form) => {
		const { props, row, rules, state } = form;
		const { input, wrong } = rules.reading(state, props);
		return Object.keys(wrong).length === 0 && Equal.equals(rules.outward(input), row);
	});
	expect(failure).toBeUndefined();
});

moments.it("for any schema, typing again what stands there changes nothing", [], function* ({ anyForm }) {
	const failure = yield* anyForm((form) => {
		const { props, row, rules } = form;
		const again = typedAgain(form);
		const { input } = rules.reading(again, props);
		return Equal.equals(rules.outward(input), row);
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
		return Equal.equals(rules.outward(rules.reading(after, props).input), row);
	});
	expect(failure).toBeUndefined();
});

moments.it(
	"for any schema whose tables have their keys from the page, typing again changes nothing, also after a reload",
	[],
	function* ({ anyForm }) {
		const failure = yield* anyForm((form) => {
			const inPage = named(form);
			const { props, row, rules } = inPage;
			const again = typedAgain(inPage);
			const kept = { ...again, typed: fromKept(rules.plan, throughJson(toKept(rules.plan, again.typed))) };
			return [form.state, again, kept].every((state) => {
				const { input, wrong } = rules.reading(state, props);
				return Object.keys(wrong).length === 0 && Equal.equals(rules.outward(input), row);
			});
		});
		expect(failure).toBeUndefined();
	},
);

moments.it("for any schema, a record that the page fills in is sent as it came", [], function* ({ anyForm }) {
	const failure = yield* anyForm((form) =>
		[form, named(form)].every(({ props, row, rules, state }) => {
			const { input, wrong } = rules.reading({ ...state, typed: typedAs(rules.plan, row) }, props);
			return Object.keys(wrong).length === 0 && Equal.equals(rules.outward(input), row);
		}),
	);
	expect(failure).toBeUndefined();
});

moments.it("for any schema, what the server says of a value finds its field", [], function* ({ anyForm }) {
	const failure = yield* anyForm(({ props, row, rules, state }) => {
		const places = Object.keys(rules.reading(state, props).drafts);
		return placesIn(row).every((place) => {
			const at = rules.pathOf(state, props, place);
			return places.some((path) => path === at || path.startsWith(`${at}.`) || at.startsWith(`${path}.`));
		});
	});
	expect(failure).toBeUndefined();
});

moments.it("for any schema, what is saved is what the form holds, and a save leaves nothing typed", [], function* ({ anyForm }) {
	const failure = yield* anyForm((form) =>
		[form, named(form)].every((each) => {
			const { props, row, rules } = each;
			const { state, save: sent } = save(rules, typedAgain(each), props, false);
			if (sent === undefined) {
				return false;
			}
			const after = saved(rules, state, props, { ...row, ...sent.input }).state;
			const { input, wrong } = rules.reading(after, props);
			return Object.keys(after.typed).length === 0 && Object.keys(wrong).length === 0 && Equal.equals(rules.outward(input), row);
		}),
	);
	expect(failure).toBeUndefined();
});
