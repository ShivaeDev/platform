import { Context, Effect, Equal, Layer, Option, Schema, type SchemaAST } from "effect";
import type { Group, Plan, Values } from "#effectui/form/lower.ts";
import { isSensitiveKey } from "@shivaedev/errors/sensitive.ts";

export interface DraftStore {
	readonly read: (key: string) => string | null;
	readonly write: (key: string, value: string | null) => void;
}
export const Drafts = Context.Reference<DraftStore | undefined>("form/Drafts", { defaultValue: () => undefined });

const ROOT = "form/draft/";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const Stored = Schema.fromJsonString(
	Schema.Struct({
		at: Schema.Number,
		byHand: Schema.optionalKey(Schema.Array(Schema.String)),
		start: Schema.Record(Schema.String, Schema.Unknown),
		typed: Schema.Record(Schema.String, Schema.Unknown),
	}),
);
const decodeStored = Schema.decodeUnknownOption(Stored);

export function draftsOf(person: string, storage: Storage, now: () => number = Date.now): Layer.Layer<never> {
	const own = `${ROOT}${encodeURIComponent(person)}/`;
	function removeWhere(gone: (key: string) => boolean) {
		for (const key of Object.keys(storage).filter((name) => name.startsWith(ROOT) && gone(name))) {
			storage.removeItem(key);
		}
	}
	const fresh = (key: string) => Option.exists(decodeStored(storage.getItem(key)), ({ at }) => now() - at < MAX_AGE_MS);
	return Layer.effect(
		Drafts,
		Effect.acquireRelease(
			Effect.sync(() => {
				removeWhere((key) => !(key.startsWith(own) && fresh(key)));
				return {
					read: (key: string) => storage.getItem(own + key),
					write: (key: string, value: string | null) =>
						Effect.runSync(Effect.ignore(Effect.try(() => (value === null ? storage.removeItem(own + key) : storage.setItem(own + key, value))))),
				};
			}),
			() => Effect.sync(() => removeWhere((key) => key.startsWith(own))),
		),
	);
}

export interface Kept {
	readonly byHand: readonly string[];
	readonly start: Values;
	readonly typed: Values;
}
export const NOTHING: Kept = { byHand: [], start: {}, typed: {} };

type Draw = { readonly from: (json: unknown) => Option.Option<unknown>; readonly to: (draft: unknown) => Option.Option<unknown> };
const isString = (value: unknown): value is string => typeof value === "string";
const only = (fits: (value: unknown) => boolean): Draw => ({ from: Option.liftPredicate(fits), to: Option.liftPredicate(fits) });

function keptAs(plan: Plan): Draw | undefined {
	switch (plan.kind) {
		case "text":
			return only(isString);
		case "list":
			return only((value) => Array.isArray(value) && value.every(isString));
		case "choice":
		case "flag":
		case "many":
		case "own":
			return jsonOf(plan.ast);
		case "moment":
			return momentIn(jsonOf(plan.ast));
		case "cases":
		case "constant":
		case "group":
		case "secret":
			return undefined;
	}
}

const TypedMoment = Schema.Struct({ date: Schema.String, time: Schema.String, zone: Schema.String });

function momentIn(picked: Draw): Draw {
	const either = (way: keyof Draw) => (value: unknown) =>
		Option.orElse(Option.liftPredicate(Schema.is(TypedMoment))(value), () => picked[way](value));
	return { from: either("from"), to: either("to") };
}

function jsonOf(ast: SchemaAST.AST): Draw {
	const codec = Schema.toCodecJson(Schema.toType(Schema.make<Schema.Codec<unknown>>(ast)));
	return { from: Schema.decodeUnknownOption(codec), to: Schema.encodeUnknownOption(codec) };
}

function plansAt(group: Group, path: string): readonly Draw[] {
	return group.flatMap(([name, plan]): readonly Draw[] => {
		if (path === name) {
			const kept = keptAs(plan);
			return kept === undefined || isSensitiveKey(name) ? [] : [kept];
		}
		if (!path.startsWith(`${name}.`) || isSensitiveKey(name)) {
			return [];
		}
		const rest = path.slice(name.length + 1);
		if (plan.kind === "group") {
			return plansAt(plan.fields, rest);
		}
		if (plan.kind !== "cases") {
			return [];
		}
		return rest === plan.tag
			? [only((tag) => (tag === null ? plan.nullable : isString(tag) && plan.cases.has(tag)))]
			: [...plan.cases.values()].flatMap((fields) => plansAt(fields, rest));
	});
}

const covers = (shown: Iterable<string>, path: string) => [...shown].some((top) => path === top || path.startsWith(`${top}.`));

function converted(group: Group, values: Values, way: keyof Draw): Values {
	return Object.fromEntries(
		Object.entries(values).flatMap(([path, value]) => {
			const found = plansAt(group, path).flatMap((plan) => Option.toArray(plan[way](value)));
			return found.length === 0 ? [] : [[path, found[0]]];
		}),
	);
}

export function encodeKept(group: Group, { byHand, start, typed }: Kept, fresh: Values): Kept {
	// Only a made up default, such as an id, must stay the same; any other one is the schema's to say again.
	const made = Object.fromEntries(Object.entries(start).filter(([path, value]) => !Equal.equals(value, fresh[path])));
	const kept = converted(group, typed, "to");
	return Object.keys(kept).length === 0
		? NOTHING
		: { byHand: byHand.filter((path) => path in kept), start: converted(group, made, "to"), typed: kept };
}

export function readKept(group: Group, store: DraftStore, key: string, shown: Iterable<string>): Kept {
	return Option.match(decodeStored(store.read(key)), {
		onNone: () => NOTHING,
		onSome: ({ start, typed, byHand = Object.keys(typed) }) => ({
			byHand,
			start: converted(group, start, "from"),
			typed: converted(group, Object.fromEntries(Object.entries(typed).filter(([path]) => covers(shown, path) || !byHand.includes(path))), "from"),
		}),
	});
}

export function writeKept(store: DraftStore, key: string, { byHand, start, typed }: Kept, shown: Iterable<string>) {
	const before = Option.getOrElse(decodeStored(store.read(key)), () => ({ at: 0, ...NOTHING }));
	const { byHand: hands = Object.keys(before.typed) } = before;
	const others = Object.fromEntries(Object.entries(before.typed).filter(([path]) => !covers(shown, path) && hands.includes(path)));
	const all = { ...others, ...typed };
	const next = Object.keys(typed).length === 0 ? (Object.keys(others).length === 0 ? {} : before.start) : { ...before.start, ...start };
	if (Object.keys(all).length > 0) {
		store.write(key, JSON.stringify({ at: Date.now(), byHand: [...new Set([...Object.keys(others), ...byHand])], start: next, typed: all }));
	} else if (before.at > 0) {
		store.write(key, null);
	}
}

export function settleKept(store: DraftStore, key: string, sent: Values) {
	const before = Option.getOrElse(decodeStored(store.read(key)), () => ({ at: 0, ...NOTHING }));
	const left = Object.fromEntries(Object.entries(before.typed).filter(([path, value]) => !Equal.equals(value, sent[path])));
	store.write(key, Object.keys(left).length === 0 ? null : JSON.stringify({ at: before.at, byHand: before.byHand, start: {}, typed: left }));
}

const NAMES_ANOTHER = /Id$/u;
const isDay = (plan: Plan) => plan.kind === "text" && plan.attrs["type"] === "date";

// A record is its own id, else the ids of what it belongs to, else its day, as in a journal.
export function recordOf(group: Group, props: Values): string {
	const given = group.filter(([name]) => props[name] !== undefined);
	const ways = [given.filter(([name]) => name === "id"), given.filter(([name]) => NAMES_ANOTHER.test(name)), given.filter(([, plan]) => isDay(plan))];
	const named = ways.find((way) => way.length > 0) ?? [];
	return named.length === 0 ? "" : JSON.stringify(named.map(([name]) => [name, props[name]]));
}
