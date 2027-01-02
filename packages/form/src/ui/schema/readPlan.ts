import { caseIn } from "#ui/schema/caseIn.ts";
import { inCase } from "#ui/schema/inCase.ts";
import type { CasesPlan, Common, Group, ListPlan, Plan, Values } from "#ui/schema/Plan.ts";
import { readMoment } from "#ui/schema/readMoment.ts";
import { readMany, readPick } from "#ui/schema/readPick.ts";
import { readRows } from "#ui/schema/readRows.ts";
import { readText } from "#ui/schema/readText.ts";
import { byKey } from "#ui/schema/rowPaths.ts";
import { itemsIn, valuesIn } from "#ui/schema/valuesIn.ts";
import { isTyped, nothingIn, type Place, settle, type Walk } from "#ui/schema/walk.ts";

export type Wrong = Readonly<Record<string, string>>;

export interface Reading {
	readonly drafts: Values;
	readonly following: ReadonlySet<string>;
	readonly input: Values;
	readonly wrong: Wrong;
}

export interface Sources {
	readonly base: Values;
	readonly defaults: Values;
	readonly follows?: Values;
	readonly stood?: Values;
	readonly typed: Values;
}

const FOLLOWS = Symbol("follows");

// What the record holds for a question that two cases share, such as the amount of an exact portion and of an estimate, answers it in both.
function carried(
	{ defaults, follows }: Walk,
	{ cases, tag }: CasesPlan,
	before: Values,
	fields: Group,
	{ home, path }: Pick<Place, "home" | "path">,
): Values {
	const were = new Map(cases.get(String(before[tag])));
	function asks(plan: Plan | undefined) {
		return plan && [plan.kind, "unit" in plan ? plan.unit : ""].join(" ");
	}
	return Object.fromEntries(
		fields.map(([name, plan]) => {
			const fresh = `${path}.${name}` in follows ? FOLLOWS : defaults[home + name];
			return [name, asks(were.get(name)) === asks(plan) ? before[name] : fresh];
		}),
	);
}

function readCase(walk: Walk, plan: CasesPlan & Common, { from, home, path }: Place): unknown {
	const before = valuesIn(from);
	const at = `${path}.${plan.tag}`;
	const given = caseIn(plan, from);
	const tag = at in walk.typed ? walk.typed[at] : given;
	walk.drafts[at] = tag === undefined ? "" : tag;
	if (tag === null || tag === false) {
		return nothingIn(plan, from);
	}
	const chosen = settle(walk, at, plan.read(tag));
	if (chosen === undefined) {
		return;
	}
	const fields = plan.cases.get(String(chosen)) ?? [];
	const inside = inCase(home, String(chosen));
	return readGroup(walk, fields, {
		from: before === undefined || given === tag ? before : carried(walk, plan, before, fields, { home: inside, path }),
		home: inside,
		path: `${path}.`,
	});
}

function readList(walk: Walk, plan: Common & ListPlan, { from, path }: Place): unknown {
	const typedHere = isTyped(walk, path, plan);
	const boxes = itemsIn(typedHere ? walk.typed[path] : from).map(String);
	walk.drafts[path] = boxes;
	if (!typedHere && from !== undefined) {
		return from;
	}
	const items = boxes.flatMap((box, index) => (box.trim() === "" ? [] : [settle(walk, `${path}.${index}`, plan.item.read(box))]));
	return boxes.some((_, index) => `${path}.${index}` in walk.wrong) ? items : settle(walk, path, plan.read(items));
}

function readField(walk: Walk, plan: Plan, place: Place): unknown {
	switch (plan.kind) {
		case "constant":
			return plan.optional ? place.from : plan.value;
		case "group":
			return readGroup(walk, plan.fields, { from: place.from, home: `${place.home}.`, path: `${place.path}.` });
		case "text":
		case "secret":
			return readText(walk, plan, place);
		case "cases":
			return readCase(walk, plan, place);
		case "list":
			return readList(walk, plan, place);
		case "rows":
			return readRows(walk, plan, place, readField);
		case "moment":
			return readMoment(walk, plan, place);
		case "many":
			return readMany(walk, plan, place);
		default:
			return readPick(walk, plan, place);
	}
}

// What follows another field is a text that the form writes for her, so it is read like one: trimmed, and wrong where hers would be.
function readFollowing(walk: Walk, plan: Plan, place: Place): unknown {
	const { path } = place;
	return plan.kind === "text" && !(path in walk.typed)
		? readField({ ...walk, typed: { ...walk.typed, [path]: String(walk.follows[path]) } }, plan, place)
		: readField(walk, plan, { ...place, from: walk.follows[path] });
}

function readGroup(walk: Walk, group: Group, { from, home, path }: Place): Values {
	const given = valuesIn(from);
	return Object.fromEntries(
		group.flatMap(([name, plan]) => {
			const at = home + name;
			const place = { from: given === undefined ? walk.defaults[at] : given[name], home: at, path: path + name };
			const isFollowing = (path === "" || given === undefined || given[name] === FOLLOWS) && place.path in walk.follows;
			if (isFollowing) {
				walk.following.add(place.path);
			}
			const value = isFollowing ? readFollowing(walk, plan, place) : readField(walk, plan, place);
			return value === undefined ? [] : [[name, value]];
		}),
	);
}

export function readPlan(group: Group, { base, defaults, follows = {}, stood = {}, typed }: Sources, accepts: (input: Values) => Wrong): Reading {
	const following = new Set<string>();
	const walk: Walk = { defaults, drafts: {}, following, follows, stood, typed, wrong: {} };
	const input = readGroup(walk, group, { from: base, home: "", path: "" });
	if (Object.keys(walk.wrong).length > 0) {
		return { drafts: walk.drafts, following, input, wrong: walk.wrong };
	}
	const wrong = Object.entries(accepts(input)).map(([path, words]) => [byKey(walk.drafts, path), words]);
	return { drafts: walk.drafts, following, input, wrong: Object.fromEntries(wrong) };
}
