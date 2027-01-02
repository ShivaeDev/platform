import { Arbitrary, Effect, Schema } from "effect";
import { propsOf } from "#test/moments/explored.ts";
import { throughJson } from "#test/moments/throughJson.ts";
import { fromKept, toKept } from "#ui/drafts/kept.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { emptyState, type FormState } from "#ui/state/form.ts";
import { formRules } from "#ui/state/formRules.ts";
import { receivedRow } from "#ui/state/receiving.ts";
import { save, saved } from "#ui/state/saving.ts";
import { typed } from "#ui/state/typed.ts";

const Id = Schema.String.pipe(Schema.withConstructorDefault(Effect.succeed("new")));
const Parts = Schema.Struct({ slug: Schema.String, title: Schema.String });
const rules = formRules({
	name: "page",
	payload: Schema.Struct({ id: Id, link: Schema.String, name: Schema.String, parts: Parts, slug: Schema.String }),
});
const TYPED = ["name", "slug", "link", "parts.title", "parts.slug"] as const;
// What the view says: the slug follows the name, the link the slug, and in the group the slug its own title.
const FOLLOWS: Readonly<Record<string, string>> = { link: "slug", "parts.slug": "parts.title", slug: "name" };

const Act = Schema.Union([
	Schema.Struct({ at: Schema.Literals(TYPED), does: Schema.Literal("types"), text: Schema.Literals(["", "a", "b"]) }),
	Schema.Struct({ does: Schema.Literals(["reloads", "saves", "newer"]) }),
]);
const World = Arbitrary.schema(Schema.Struct({ acts: Schema.Array(Act).check(Schema.isMaxLength(8)), isRecord: Schema.Boolean }));
interface World {
	readonly acts: readonly (typeof Act.Type)[];
	readonly isRecord: boolean;
}

function drawnWith(state: FormState, row: Values) {
	const props = propsOf(row);
	for (const path of TYPED) {
		props.drawn.names.set(path, path);
	}
	for (let turn = 0; turn < 4; turn += 1) {
		const { drafts } = rules.reading(state, props);
		for (const [path, source] of Object.entries(FOLLOWS)) {
			props.drawn.follows.set(path, drafts[source]);
		}
	}
	return props;
}
function recordOf({ link, name, "parts.slug": slug, "parts.title": title, slug: own }: Readonly<Record<string, string>>) {
	return { id: "1", link, name, parts: { slug, title }, slug: own };
}
const RECORD = { id: "1", link: "l", name: "n", parts: { slug: "p", title: "t" }, slug: "" };

interface Moment {
	readonly held: Readonly<Record<string, string>>;
	readonly hers: Readonly<Record<string, string>>;
	readonly row: Values;
	readonly state: FormState;
}
function after(act: World["acts"][number], isRecord: boolean, now: Moment): Moment {
	const { held, hers, row, state } = now;
	const props = drawnWith(state, row);
	switch (act.does) {
		case "types": {
			const next = typed(rules, state, props, { also: {}, at: null, path: act.at, value: act.text });
			return { ...now, hers: { ...hers, [act.at]: act.text }, state: next };
		}
		case "reloads": {
			const kept = fromKept(rules.plan, throughJson(toKept(rules.plan, state.typed)));
			return { ...now, row: isRecord ? recordOf(held) : row, state: { ...emptyState(rules.starting()), typed: kept } };
		}
		case "newer": {
			const next = isRecord ? recordOf(held) : { ...row };
			return { ...now, row: next, state: receivedRow(rules, state, drawnWith(state, next), row) };
		}
		default: {
			const step = save(rules, state, props, false);
			const next = step.save === undefined ? step.state : saved(rules, step.state, props, undefined).state;
			return { held: isRecord ? { ...held, ...hers } : held, hers: {}, row, state: next };
		}
	}
}

// What stands in the form after these acts, and what should: what she typed, else what it follows, and in a record what that holds.
export function followedThrough({ acts, isRecord }: World) {
	const { held, hers, row, state } = acts.reduce<Moment>((now, act) => after(act, isRecord, now), {
		held: isRecord ? { link: "l", name: "n", "parts.slug": "p", "parts.title": "t", slug: "" } : {},
		hers: {},
		row: isRecord ? RECORD : {},
		state: emptyState(rules.starting()),
	});
	function expected(path: string): string {
		const source = FOLLOWS[path];
		return hers[path] ?? held[path] ?? (source === undefined ? "" : expected(source));
	}
	const { drafts } = rules.reading(state, drawnWith(state, row));
	return {
		expected: Object.fromEntries(TYPED.map((path) => [path, expected(path)])),
		stands: Object.fromEntries(TYPED.map((path) => [path, drafts[path]])),
	};
}

export function anyFollower(holds: (world: ReturnType<typeof followedThrough>) => boolean) {
	return Effect.map(
		Arbitrary.checkEffect(World, (world) => holds(followedThrough(world)), { maxShrinks: 300, runs: 1500, seed: 3 }),
		Arbitrary.formatCheckFailure,
	);
}
