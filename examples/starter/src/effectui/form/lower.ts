import { Effect, Redacted, Schema, SchemaAST, SchemaParser } from "effect";
import { formatIssue } from "@shivaedev/form/formatIssue.ts";
import { NumberFromInput } from "@shivaedev/form/numberFromInput.ts";

export type Values = Readonly<Record<string, unknown>>;
type Read = (draft: unknown) => { readonly value: unknown } | { readonly wrong: string };
export type Group = readonly (readonly [name: string, plan: Plan])[];

interface Common {
	readonly nullable: boolean;
	readonly optional: boolean;
	readonly start: Effect.Effect<unknown, unknown> | undefined;
}
interface Text {
	readonly attrs: Readonly<Record<string, string>>;
	readonly kind: "secret" | "text";
	readonly read: Read;
	readonly unit: string | undefined;
}
export type Plan = Common &
	(
		| Text
		| { readonly cases: ReadonlyMap<string, Group>; readonly kind: "cases"; readonly read: Read; readonly tag: string }
		| { readonly choices: readonly unknown[]; readonly kind: "choice"; readonly read: Read }
		| { readonly fields: Group; readonly kind: "group" }
		| { readonly item: Text; readonly kind: "list"; readonly most: number }
		| { readonly kind: "constant"; readonly value: unknown }
		| { readonly kind: "flag" | "own"; readonly read: Read }
	);

export function lower(ast: SchemaAST.Objects): Group {
	return ast.propertySignatures.map(({ name, type }) => [String(name), lowerField(type)]);
}

function lowerField(ast: SchemaAST.AST): Plan {
	const members = flat(ast);
	const real = members.filter(({ _tag }) => _tag !== "Null" && _tag !== "Undefined");
	const common = {
		nullable: members.some(({ _tag }) => _tag === "Null"),
		optional: ast.context?.isOptional === true,
		start: ast.context?.constructorDefault,
	};
	const [first] = real;
	const literals = real.flatMap((member) => (member._tag === "Literal" ? [member.literal] : []));
	if (first !== undefined && literals.length === real.length) {
		return literals.length === 1 && !common.nullable
			? { ...common, kind: "constant", value: literals[0] }
			: { ...common, choices: literals, kind: "choice", read: reader(ast) };
	}
	const structs = real.flatMap((member) => (member._tag === "Objects" && member.indexSignatures.length === 0 ? [member] : []));
	const always = !common.nullable && !common.optional;
	if (always && real.length > 1 && structs.length === real.length) {
		return { ...common, ...casesOf(structs, ast) };
	}
	if (real.length > 1 && real.every((member) => isText(SchemaAST.toType(member)))) {
		return { ...common, attrs: always ? { "aria-required": "true" } : {}, kind: "text", read: reader(ast), unit: undefined };
	}
	if (first === undefined || real.length > 1) {
		return { ...common, kind: "own", read: reader(SchemaAST.toType(ast)) };
	}
	if (first._tag === "Boolean") {
		return { ...common, kind: "flag", read: reader(SchemaAST.toType(ast)) };
	}
	if (first._tag === "Objects" && structs.length === 1 && always) {
		return { ...common, fields: lower(first), kind: "group" };
	}
	if (always && first._tag === "Arrays" && first.elements.length === 0 && first.rest[0] !== undefined) {
		const item = textOf(first.rest[0]);
		if (item !== undefined) {
			return { ...common, item, kind: "list", most: Number(limit(first, "maxLength") ?? limit(first, "maximum") ?? Number.POSITIVE_INFINITY) };
		}
	}
	return { ...common, ...(textOf(first, !always) ?? { kind: "own", read: reader(SchemaAST.toType(ast)) }) };
}

function textOf(ast: SchemaAST.AST, mayBeBlank = false): Text | undefined {
	const attrs = { ...attrsOf(ast), ...(mayBeBlank ? {} : { "aria-required": "true" }) };
	const unit = checksOf(ast)
		.map((check) => check.annotations?.["unit"])
		.find((found) => typeof found === "string");
	const typed = SchemaAST.toType(ast);
	if (typed._tag === "Number") {
		const read = reader(Schema.make<Schema.Codec<unknown, number>>(typed), NumberFromInput);
		return { attrs: { ...attrs, inputmode: "step" in attrs ? "numeric" : "decimal" }, kind: "text", read, unit };
	}
	if (isText(typed)) {
		// Only a transformation from text, such as Trim, can read what a person types; any other one is the wire's business.
		return { attrs, kind: "text", read: reader(SchemaAST.toEncoded(ast)._tag === "String" ? ast : typed), unit };
	}
	const id = (ast.annotations?.["representation"] as { readonly id?: string } | undefined)?.id;
	return id === "effect/schema/Redacted" ? { attrs: { ...attrs, type: "password" }, kind: "secret", read: reader(typed), unit } : undefined;
}

function casesOf(structs: readonly SchemaAST.Objects[], ast: SchemaAST.AST) {
	const [first] = structs;
	for (const { name } of first?.propertySignatures ?? []) {
		const tags = structs.map((struct) => struct.propertySignatures.find((property) => property.name === name)?.type);
		const values = tags.flatMap((tag) => (tag?._tag === "Literal" ? [String(tag.literal)] : []));
		if (new Set(values).size === structs.length) {
			const cases = new Map(structs.map((struct, index) => [values[index] ?? "", lower(struct)]));
			return { cases, kind: "cases", read: reader(Schema.Literals(values).ast), tag: String(name) } as const;
		}
	}
	return { kind: "own", read: reader(SchemaAST.toType(ast)) } as const;
}

function isText(ast: SchemaAST.AST): boolean {
	return ast._tag === "String" || ast._tag === "TemplateLiteral" || (ast._tag === "Literal" && typeof ast.literal === "string");
}

function flat(ast: SchemaAST.AST): readonly SchemaAST.AST[] {
	return ast._tag === "Union" ? ast.types.flatMap(flat) : [ast];
}

function reader(to: SchemaAST.AST | Schema.Codec<unknown, number>, from?: typeof NumberFromInput): Read {
	const schema = "ast" in to ? to : Schema.make<Schema.Codec<unknown, unknown>>(to);
	const codec = from === undefined ? schema : from.pipe(Schema.decodeTo(schema as Schema.Codec<unknown, number>));
	const decode = SchemaParser.decodeUnknownResult(codec as Schema.Codec<unknown, unknown>);
	return (draft) => {
		const result = decode(draft);
		return result._tag === "Success" ? { value: result.success } : { wrong: formatIssue(result.failure).issues[0]?.message ?? "" };
	};
}

const FORMATS: Readonly<Record<string, string>> = { date: "date", email: "email", time: "time", uri: "url" };

function attrsOf(ast: SchemaAST.AST): Readonly<Record<string, string>> {
	const format = FORMATS[String(SchemaAST.resolve(ast)?.["format"])];
	const maxlength = limit(ast, "maxLength") ?? (SchemaAST.toType(ast)._tag === "String" ? limit(ast, "maximum") : undefined);
	const whole = checksOf(ast).some((check) => representation(check)?.id === "effect/schema/isInt");
	return {
		...(format !== undefined && { type: format }),
		...(maxlength !== undefined && { maxlength: String(maxlength) }),
		...(whole && { step: "1" }),
	};
}

function checksOf(ast: SchemaAST.AST): readonly SchemaAST.Check<unknown>[] {
	return [...(ast.checks ?? []), ...(ast.encoding ?? []).flatMap(({ to }) => checksOf(to))];
}

function representation(check: SchemaAST.Check<unknown>) {
	return check.annotations?.["representation"] as { readonly id: string; readonly payload?: Values } | undefined;
}

function limit(ast: SchemaAST.AST, name: string): unknown {
	return checksOf(ast)
		.map((check) => representation(check)?.payload?.[name])
		.find((found) => found !== undefined);
}

export function defaultsOf(group: Group, prefix = ""): Values {
	return Object.fromEntries(
		group.flatMap(([name, plan]) => {
			const path = prefix + name;
			if (plan.start !== undefined) {
				return [[path, Effect.runSync(plan.start)]];
			}
			const inner = plan.kind === "group" ? [plan.fields] : plan.kind === "cases" ? [...plan.cases.values()] : [];
			return inner.flatMap((fields) => Object.entries(defaultsOf(fields, `${path}.`)));
		}),
	);
}

export interface Reading {
	readonly drafts: Values;
	readonly input: Values;
	readonly wrong: Readonly<Record<string, string>>;
}

// One walk over the plan. What nobody typed goes out as it came in, so a round trip through text changes nothing.
export function read(
	group: Group,
	{ base, defaults, typed }: { readonly base: Values; readonly defaults: Values; readonly typed: Values },
	accepts: (input: Values) => Readonly<Record<string, string>>,
): Reading {
	const drafts: Record<string, unknown> = {};
	const wrong: Record<string, string> = {};
	function settle(path: string, result: ReturnType<Read>) {
		if ("wrong" in result) {
			wrong[path] = result.wrong;
			return;
		}
		return result.value;
	}
	function text(path: string, plan: Common & Text, from: unknown) {
		const typedHere = path in typed;
		const draft = typedHere ? typed[path] : (from ?? "");
		drafts[path] = plan.kind === "secret" && draft === "" ? Redacted.make("") : plan.kind === "secret" ? draft : String(draft);
		if (!typedHere && (from !== undefined || plan.optional)) {
			return from;
		}
		const blank = String(plan.kind === "secret" ? Redacted.value(drafts[path] as Redacted.Redacted<string>) : draft).trim() === "";
		if (blank && plan.nullable) {
			return null;
		}
		const result = plan.read(drafts[path]);
		return blank && plan.optional && "wrong" in result ? undefined : settle(path, result);
	}
	function field(path: string, plan: Plan, from: unknown): unknown {
		switch (plan.kind) {
			case "constant":
				return from ?? (plan.optional ? undefined : plan.value);
			case "group":
				return fields(plan.fields, `${path}.`, from as Values | undefined);
			case "text":
			case "secret":
				return text(path, plan, from);
			case "cases": {
				const before = from as Values | null | undefined;
				const at = `${path}.${plan.tag}`;
				const tag = at in typed ? typed[at] : before?.[plan.tag];
				drafts[at] = tag;
				const chosen = settle(at, plan.read(tag));
				return chosen === undefined
					? chosen
					: fields(plan.cases.get(String(chosen)) ?? [], `${path}.`, before?.[plan.tag] === tag ? (before ?? undefined) : undefined);
			}
			case "list": {
				const boxes = (path in typed ? typed[path] : ((from as readonly unknown[] | undefined) ?? []).map(String)) as readonly string[];
				drafts[path] = boxes;
				if (!(path in typed) && from !== undefined) {
					return from;
				}
				return boxes.flatMap((box, index) => (box.trim() === "" ? [] : [settle(`${path}.${index}`, plan.item.read(box))]));
			}
			case "flag":
			case "choice":
			case "own": {
				const value = path in typed ? typed[path] : from;
				drafts[path] = value;
				if (value === undefined && (plan.kind === "flag" || plan.optional || plan.nullable)) {
					return plan.optional ? undefined : plan.nullable ? null : false;
				}
				return path in typed || from === undefined ? settle(path, plan.read(value)) : from;
			}
		}
	}
	function fields(inside: Group, prefix: string, from: Values | undefined): Values {
		return Object.fromEntries(
			inside.flatMap(([name, plan]) => {
				const path = prefix + name;
				const value = field(path, plan, from === undefined ? defaults[path] : from[name]);
				return value === undefined ? [] : [[name, value]];
			}),
		);
	}
	const input = fields(group, "", base);
	return { drafts, input, wrong: Object.keys(wrong).length > 0 ? wrong : accepts(input) };
}
