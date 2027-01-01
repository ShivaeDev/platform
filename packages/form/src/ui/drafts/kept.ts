import { Option, Schema, type SchemaAST } from "effect";
import { isSensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { TypedMoment } from "#ui/schema/moment.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";

type Turn = (value: unknown) => Option.Option<unknown>;

interface Kept {
	readonly from: Turn;
	readonly to: Turn;
}

function isString(value: unknown): value is string {
	return typeof value === "string";
}

function asItIs(fits: (value: unknown) => boolean): Kept {
	const turn = Option.liftPredicate(fits);
	return { from: turn, to: turn };
}

function asJson(ast: SchemaAST.AST): Kept {
	const codec = Schema.toCodecJson(Schema.toType(Schema.make<Schema.Codec<unknown>>(ast)));
	return { from: Schema.decodeUnknownOption(codec), to: Schema.encodeUnknownOption(codec) };
}

function asMoment(picked: Kept): Kept {
	const typed = Option.liftPredicate(Schema.is(TypedMoment));
	return {
		from: (value) => Option.orElse(typed(value), () => picked.from(value)),
		to: (value) => Option.orElse(typed(value), () => picked.to(value)),
	};
}

function keptAs(plan: Plan): readonly Kept[] {
	switch (plan.kind) {
		case "text":
			return [asItIs(isString)];
		case "list":
			return [asItIs((value) => Array.isArray(value) && value.every(isString))];
		case "days":
			return [asItIs((value) => (value === null ? plan.nullable || plan.optional : plan.isSpan(value)))];
		case "choice":
		case "flag":
		case "many":
		case "own":
			return [asJson(plan.ast)];
		case "moment":
			return [asMoment(asJson(plan.ast))];
		default:
			return [];
	}
}

// How the text of a field is kept on the device, and nothing where it must not be: a password, or a field with the name of one.
function keptAt(group: Group, path: string): readonly Kept[] {
	return group.flatMap(([name, plan]): readonly Kept[] => {
		const inside = path.startsWith(`${name}.`);
		if (isSensitiveKey(name) || !(inside || path === name)) {
			return [];
		}
		if (!inside) {
			return keptAs(plan);
		}
		const rest = path.slice(name.length + 1);
		if (plan.kind === "group") {
			return keptAt(plan.fields, rest);
		}
		if (plan.kind !== "cases") {
			return [];
		}
		return rest === plan.tag
			? [asItIs((tag) => (tag === null ? plan.nullable : isString(tag) && plan.cases.has(tag)))]
			: [...plan.cases.values()].flatMap((fields) => keptAt(fields, rest));
	});
}

function turned(group: Group, values: Values, way: keyof Kept): Values {
	return Object.fromEntries(
		Object.entries(values).flatMap(([path, value]) => {
			const found = keptAt(group, path).flatMap((kept) => Option.toArray(kept[way](value)));
			return found.length === 0 ? [] : [[path, found[0]]];
		}),
	);
}

export function toKept(group: Group, values: Values): Values {
	return turned(group, values, "to");
}

export function fromKept(group: Group, values: Values): Values {
	return turned(group, values, "from");
}
