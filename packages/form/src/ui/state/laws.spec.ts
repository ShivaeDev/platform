import { Equal } from "effect";
import { expect } from "vitest";
import { everyList, livedIn, onScreen, placesIn, rules, sameRows, seen } from "#test/moments/anyLife.ts";
import { moments } from "#test/moments/moments.ts";
import { throughJson } from "#test/moments/throughJson.ts";
import { fromKept, toKept } from "#ui/drafts/kept.ts";
import { keyOf, rowsIn } from "#ui/schema/rows.ts";
import { typedAs } from "#ui/schema/typedAs.ts";
import { emptyState, type FormState, onlyShown } from "#ui/state/form.ts";
import { tookTheirs } from "#ui/state/overtaken.ts";
import { receivedRow } from "#ui/state/receiving.ts";
import { addedRow, removedRow, rowBack } from "#ui/state/rowEdits.ts";
import { save, saved } from "#ui/state/saving.ts";
import { shownForm } from "#ui/state/shownForm.ts";
import { typed } from "#ui/state/typed.ts";

moments.it("in any life of a form, adding a row and removing it again changes nothing", [], function* ({ anyLife }) {
	const failure = yield* anyLife((world) =>
		everyList(world, (state, path) => {
			const props = onScreen(world.shop);
			const before = new Set(rowsIn(rules.reading(state, props).drafts[path]).map(keyOf));
			const more = addedRow(rules, state, props, path);
			const added =
				rowsIn(rules.reading(more, props).drafts[path])
					.map(keyOf)
					.find((key) => !before.has(key)) ?? "";
			return Equal.equals(seen(removedRow(rules, more, props, { key: added, path }), world.shop), seen(state, world.shop));
		}),
	);
	expect(failure).toBeUndefined();
});

moments.it("in any life of a form, opening a record and saving it sends the record", [], function* ({ anyLife }) {
	const failure = yield* anyLife(({ shop }) => Equal.equals(seen(emptyState(rules.starting()), shop), { input: shop, wrong: {} }));
	expect(failure).toBeUndefined();
});

moments.it("in any life of a form, a newer record changes only what nobody has written in", [], function* ({ anyLife }) {
	const failure = yield* anyLife((world) => {
		const state = livedIn(world);
		const mine = seen(state, world.shop);
		const before = seen(emptyState(rules.starting()), world.shop);
		const after = receivedRow(rules, state, onScreen(world.newer), onScreen(world.shop).row);
		const now = seen(after, world.newer);
		function wrongIn(field: string, { wrong }: typeof now) {
			return Object.keys(wrong).some((path) => path.startsWith(field));
		}
		return rules.plan.every(([field, { kind }]) => {
			function was(record: typeof world.newer) {
				return Object.entries(record).find(([name]) => name === field)?.[1];
			}
			const isMine = wrongIn(field, mine) !== wrongIn(field, before) || !Equal.equals(mine.input[field], before.input[field]);
			return (
				kind === "group"
				|| kind === "cases"
				|| (wrongIn(field, now) === (isMine && wrongIn(field, mine)) && sameRows(now.input[field], isMine ? mine.input[field] : was(world.newer)))
			);
		});
	});
	expect(failure).toBeUndefined();
});

moments.it("in any life of a form, removing a row and putting it back changes nothing", [], function* ({ anyLife }) {
	const failure = yield* anyLife((world) =>
		everyList(world, (state, path) => {
			const props = onScreen(world.shop);
			return rowsIn(rules.reading(state, props).drafts[path])
				.map(keyOf)
				.every((key) => {
					const gone = removedRow(rules, state, props, { key, path });
					const blank = key.startsWith("+") && !Object.keys(state.typed).some((at) => at.startsWith(`${path}.${key}.`));
					return blank || Equal.equals(seen(rowBack(rules, gone, props, path), world.shop), seen(state, world.shop));
				});
		}),
	);
	expect(failure).toBeUndefined();
});

moments.it("in any life of a form, a save that is answered changes nothing that she wrote meanwhile", [], function* ({ anyLife }) {
	const failure = yield* anyLife((world) => {
		const props = onScreen(world.shop);
		const step = save(rules, livedIn({ ...world, acts: world.acts.slice(0, 4) }), props, false);
		const later = livedIn({ ...world, acts: world.acts.slice(4) }, step.state);
		return step.save === undefined || Equal.equals(seen(saved(rules, later, props, undefined).state, world.shop), seen(later, world.shop));
	});
	expect(failure).toBeUndefined();
});

moments.it("in any life of a form, what was saved stands there, and nothing is left to save", [], function* ({ anyLife }) {
	const failure = yield* anyLife((world) => {
		const state = livedIn(world);
		const props = onScreen(world.shop);
		const step = save(rules, state, props, false);
		if (step.save === undefined) {
			return true;
		}
		const { input } = seen(state, world.shop);
		const after = saved(rules, step.state, props, undefined).state;
		const next = receivedRow(rules, after, onScreen(input), props.row);
		return (
			Object.keys(next.typed).length === 0
			&& Equal.equals(seen(after, world.shop).input, input)
			&& Equal.equals(rules.reading(next, onScreen(input)).input, input)
		);
	});
	expect(failure).toBeUndefined();
});

moments.it("in any life of a form, removing a row and typing in another give the same in either order", [], function* ({ anyLife }) {
	const failure = yield* anyLife((world) =>
		everyList(world, (state, path) => {
			const props = onScreen(world.shop);
			const { drafts } = rules.reading(state, props);
			const [gone, ...others] = rowsIn(drafts[path]).map(keyOf);
			const text = placesIn(rules.plan, drafts).find(
				(place) => place.kind === "text" && others.some((key) => place.path.startsWith(`${path}.${key}.`)),
			);
			if (gone === undefined || text === undefined) {
				return true;
			}
			const [first, at] = [gone, text.path];
			function removes(now: FormState) {
				return removedRow(rules, now, props, { key: first, path });
			}
			function types(now: FormState) {
				return typed(rules, now, props, { also: {}, at: null, path: at, value: "5" });
			}
			return Equal.equals(seen(removes(types(state)), world.shop), seen(types(removes(state)), world.shop));
		}),
	);
	expect(failure).toBeUndefined();
});

moments.it("in any life of a form, taking theirs of every field gives the record", [], function* ({ anyLife }) {
	const failure = yield* anyLife((world) => {
		const props = onScreen(world.shop);
		const state = rules.plan.reduce((now, [field, { kind }]) => (kind === "group" ? now : tookTheirs(rules, now, props, field)), livedIn(world));
		const { input } = seen(state, world.shop);
		return rules.plan.every(
			([field, { kind }]) => kind === "group" || Equal.equals(input[field], Object.entries(world.shop).find(([name]) => name === field)?.[1]),
		);
	});
	expect(failure).toBeUndefined();
});

moments.it("in any life of a form, typing what stands there already sends the record", [], function* ({ anyLife }) {
	const failure = yield* anyLife(({ shop }) =>
		Equal.equals(seen({ ...emptyState(rules.starting()), typed: typedAs(rules.plan, shop) }, shop), { input: shop, wrong: {} }),
	);
	expect(failure).toBeUndefined();
});

moments.it("in any life of a form, what the device kept reads as it did before", [], function* ({ anyLife }) {
	const failure = yield* anyLife((world) => {
		const state = livedIn(world);
		const kept = throughJson(toKept(rules.plan, state.typed));
		return Equal.equals(seen({ ...state, typed: fromKept(rules.plan, kept) }, world.shop), seen(state, world.shop));
	});
	expect(failure).toBeUndefined();
});

moments.it("in any life of a form, one that only shows looks as if nobody had touched it", [], function* ({ anyLife }) {
	const failure = yield* anyLife((world) => {
		const props = { ...onScreen(world.shop), readOnly: true };
		function told(state: FormState) {
			const { before, dirty, drafts, failed, overtaken, saving, told: words, wrong } = shownForm(rules, state, props);
			return { before, dirty, drafts, failed, overtaken, saving, words, wrong };
		}
		const lived = { ...livedIn(world), refused: { field: null, message: "No" }, submitted: true };
		return Equal.equals(told(onlyShown(lived)), told(emptyState(rules.starting())));
	});
	expect(failure).toBeUndefined();
});
