import { DateTime, Effect, Option, Redacted, Result, Schema, SchemaAST, SchemaParser } from "effect";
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
	readonly long: boolean;
	readonly read: Read;
	readonly unit: string | undefined;
}
export type Plan = Common &
	(
		| Text
		| { readonly cases: ReadonlyMap<string, Group>; readonly kind: "cases"; readonly read: Read; readonly tag: string }
		| { readonly ast: SchemaAST.AST; readonly choices: readonly unknown[]; readonly kind: "choice"; readonly read: Read }
		| { readonly fields: Group; readonly kind: "group" }
		| { readonly item: Text; readonly kind: "list"; readonly most: number; readonly read: Read }
		| { readonly ast: SchemaAST.AST; readonly choices: readonly unknown[]; readonly kind: "many"; readonly read: Read }
		| { readonly ast: SchemaAST.AST; readonly kind: "moment"; readonly read: Read; readonly utc: boolean }
		| { readonly kind: "constant"; readonly value: unknown }
		| { readonly ast: SchemaAST.AST; readonly kind: "flag" | "own"; readonly read: Read }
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
	const literals = real.flatMap(literalsOf);
	if (first !== undefined && real.every((member) => literalsOf(member).length > 0)) {
		return literals.length === 1 && members.length === 1
			? { ...common, kind: "constant", value: literals[0] }
			: { ...common, ast, choices: literals, kind: "choice", read: picked(SchemaAST.toType(ast)) };
	}
	const structs = real.flatMap((member) => (member._tag === "Objects" && member.indexSignatures.length === 0 ? [member] : []));
	const always = !common.nullable && !common.optional;
	if (!common.optional && (real.length > 1 || (common.nullable && structs.length > 0)) && structs.length === real.length) {
		return { ...common, ...casesOf(structs, ast) };
	}
	if (real.length > 1 && real.every((member) => isText(SchemaAST.toType(member)))) {
		return { ...common, ...asked({}, reader(ast), !always), kind: "text", long: false, unit: undefined };
	}
	if (first === undefined || real.length > 1) {
		return { ...common, ast, kind: "own", read: reader(SchemaAST.toType(ast)) };
	}
	if (first._tag === "Boolean") {
		return { ...common, ast, kind: "flag", read: reader(SchemaAST.toType(ast)) };
	}
	if (first._tag === "Objects" && structs.length === 1 && always) {
		return { ...common, fields: lower(first), kind: "group" };
	}
	if (always && first._tag === "Arrays" && first.elements.length === 0 && first.rest[0] !== undefined) {
		const item = textOf(first.rest[0]);
		if (item !== undefined) {
			return {
				...common,
				item,
				kind: "list",
				most: Number(limit(first, "maxLength") ?? limit(first, "maximum") ?? Number.POSITIVE_INFINITY),
				read: reader(SchemaAST.toType(ast)),
			};
		}
		return { ...common, ast, choices: flat(first.rest[0]).flatMap(literalsOf), kind: "many", read: reader(SchemaAST.toType(ast)) };
	}
	const id = idOf(SchemaAST.toType(first));
	if (real.length === 1 && (id === "effect/schema/Date" || id === "effect/schema/DateTimeUtc")) {
		return { ...common, ast, kind: "moment", read: reader(SchemaAST.toType(ast)), utc: id === "effect/schema/DateTimeUtc" };
	}
	return { ...common, ...(textOf(first, !always) ?? { ast, kind: "own", read: reader(SchemaAST.toType(ast)) }) };
}

function literalsOf(ast: SchemaAST.AST): readonly unknown[] {
	return ast._tag === "Literal" ? [ast.literal] : ast._tag === "Enum" ? ast.enums.map(([, value]) => value) : [];
}

function textOf(ast: SchemaAST.AST, mayBeBlank = false): Text | undefined {
	const { maxlength, ...attrs } = attrsOf(ast);
	const unit = checksOf(ast)
		.map((check) => check.annotations?.["unit"])
		.find((found) => typeof found === "string");
	const typed = SchemaAST.toType(ast);
	if (typed._tag === "Number") {
		const read = reader(Schema.make<Schema.Codec<unknown, number>>(typed), NumberFromInput);
		const whole = "step" in attrs;
		const reads: Read = whole ? read : (draft) => read(String(draft).replace(/,(?!\d{3}$)/u, "."));
		return { ...asked({ ...attrs, inputmode: whole ? "numeric" : "decimal" }, reads, mayBeBlank), kind: "text", long: false, unit };
	}
	if (isText(typed)) {
		const decode = reader(SchemaAST.toEncoded(ast)._tag === "String" ? ast : typed);
		const empty = EMPTY[attrs["type"] ?? ""];
		const read: Read = empty === undefined ? decode : (draft) => (draft === "" ? { wrong: empty } : decode(draft));
		return { ...asked(attrs, read, mayBeBlank), kind: "text", long: !("type" in attrs) && Number(maxlength) > ONE_LINE, unit };
	}
	return idOf(ast) === "effect/schema/Redacted"
		? { ...asked({ ...attrs, type: "password" }, secret(typed), mayBeBlank, Redacted.make("")), kind: "secret", long: false, unit }
		: undefined;
}

function asked(attrs: Text["attrs"], read: Read, mayBeBlank: boolean, blank: unknown = "") {
	const required = !mayBeBlank && (Redacted.isRedacted(blank) || "wrong" in read(blank));
	return { attrs: { autocomplete: attrs["type"] === "email" ? "email" : "off", ...attrs, ...(required && { "aria-required": "true" }) }, read };
}

export function mayBeBlank(plan: Plan): boolean {
	return "attrs" in plan ? !("aria-required" in plan.attrs) : plan.kind !== "flag" && (plan.nullable || plan.optional);
}

// Redacted hides why its text is refused, so the text inside is asked first.
function secret(ast: SchemaAST.AST): Read {
	const whole = reader(ast);
	const inside = ast._tag === "Declaration" && ast.typeParameters[0] !== undefined ? reader(ast.typeParameters[0]) : undefined;
	return (draft) => {
		const text = inside !== undefined && Redacted.isRedacted(draft) ? inside(Redacted.value(draft)) : undefined;
		return text !== undefined && "wrong" in text ? text : whole(draft);
	};
}

function picked(ast: SchemaAST.AST): Read {
	const read = reader(ast);
	const own = ast.annotations?.["message"];
	return (draft) => (draft === undefined ? { wrong: typeof own === "string" ? own : "Pick one" } : read(draft));
}

function idOf(ast: SchemaAST.AST): string | undefined {
	return (ast.annotations?.["representation"] as { readonly id?: string } | undefined)?.id;
}

function casesOf(structs: readonly SchemaAST.Objects[], ast: SchemaAST.AST) {
	const [first] = structs;
	const names = first?.propertySignatures.map(({ name }) => name) ?? [];
	for (const name of ["_tag", "kind", ...names]) {
		const tags = structs.map((struct) => struct.propertySignatures.find((property) => property.name === name)?.type);
		const values = tags.flatMap((tag) => (tag?._tag === "Literal" ? [String(tag.literal)] : []));
		if (new Set(values).size === structs.length) {
			const cases = new Map(structs.map((struct, index) => [values[index] ?? "", lower(struct)]));
			return { cases, kind: "cases", read: picked(Schema.Literals(values).ast), tag: String(name) } as const;
		}
	}
	return { ast, kind: "own", read: reader(SchemaAST.toType(ast)) } as const;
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
		const typed = decode(draft);
		const result = typed._tag === "Failure" && typeof draft === "string" ? Result.orElse(decode(draft.trim()), () => typed) : typed;
		return result._tag === "Success" ? { value: result.success } : { wrong: formatIssue(result.failure).issues[0]?.message ?? "" };
	};
}

const ONE_LINE = 200;
const EMPTY: Readonly<Record<string, string>> = { date: "Pick a day", time: "Pick a time" };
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

const inCase = (path: string, tag: string) => `${path}[${tag}].`;

export function defaultsOf(group: Group, prefix = ""): Values {
	return Object.fromEntries(
		group.flatMap(([name, plan]) => {
			const path = prefix + name;
			if (plan.start !== undefined) {
				return [[path, Effect.runSync(plan.start)]];
			}
			if (plan.kind === "cases") {
				return [...plan.cases].flatMap(([tag, fields]) => Object.entries(defaultsOf(fields, inCase(path, tag))));
			}
			return plan.kind === "group" ? Object.entries(defaultsOf(plan.fields, `${path}.`)) : [];
		}),
	);
}

export function typedAs(group: Group, values: Values, prefix = "", whole = false): Values {
	return Object.fromEntries(
		group.flatMap(([name, plan]): readonly (readonly [string, unknown])[] => {
			const path = prefix + name;
			if (!(name in values)) {
				return whole && plan.optional ? [[path, undefined]] : [];
			}
			const value = values[name];
			switch (plan.kind) {
				case "group":
					return Object.entries(typedAs(plan.fields, value as Values, `${path}.`, true));
				case "cases": {
					if (value === null) {
						return [[`${path}.${plan.tag}`, null]];
					}
					const chosen = value as Values;
					const tag = chosen[plan.tag];
					return [[`${path}.${plan.tag}`, tag], ...Object.entries(typedAs(plan.cases.get(String(tag)) ?? [], chosen, `${path}.`, true))];
				}
				case "list":
					return [[path, (value as readonly unknown[]).map(String)]];
				case "text":
					return [[path, String(value ?? "")]];
				default:
					return [[path, value]];
			}
		}),
	);
}

export interface TypedMoment {
	readonly date: string;
	readonly time: string;
	readonly zone: string;
}

const isInstant = (draft: unknown): draft is Date | DateTime.Utc => draft instanceof Date || (DateTime.isDateTime(draft) && DateTime.isUtc(draft));

export function shownMoment(draft: unknown, zone: string): TypedMoment {
	if (isInstant(draft)) {
		const [date = "", time = ""] = DateTime.formatIsoZoned(DateTime.makeZonedUnsafe(draft, { timeZone: zone })).split("T");
		return { date, time: time.slice(0, 5), zone };
	}
	return (draft as TypedMoment | undefined) ?? { date: "", time: "", zone };
}

function instantOf({ date, time, zone }: TypedMoment, utc: boolean): ReturnType<Read> {
	if (date === "" || time === "") {
		return { wrong: date === "" ? "Pick a day" : "Pick a time" };
	}
	const at = DateTime.makeZoned(`${date}T${time}:00`, { adjustForTimeZone: true, disambiguation: "reject", timeZone: zone });
	return Option.match(at, {
		onNone: () => ({ wrong: "The clocks change then. Pick another time" }),
		onSome: (found) => ({ value: utc ? DateTime.toUtc(found) : DateTime.toDateUtc(found) }),
	});
}

function fits(plan: Plan, draft: unknown): boolean {
	switch (plan.kind) {
		case "text":
			return typeof draft === "string";
		case "secret":
			return Redacted.isRedacted(draft);
		case "list":
			return Array.isArray(draft) && draft.every((each) => typeof each === "string");
		case "many":
			return Array.isArray(draft);
		case "flag":
			return draft === null || typeof draft === "boolean";
		case "moment":
			return draft === null || isInstant(draft) || (typeof draft === "object" && "zone" in draft);
		case "choice":
			return draft === null || "value" in plan.read(draft);
		case "cases":
		case "constant":
		case "group":
		case "own":
			return true;
	}
}

export function casesAround(group: Group, path: string, drafts: Values, prefix = ""): Values {
	return Object.assign(
		{},
		...group.map(([name, plan]) => {
			const at = prefix + name;
			if (!path.startsWith(`${at}.`)) {
				return {};
			}
			if (plan.kind === "group") {
				return casesAround(plan.fields, path, drafts, `${at}.`);
			}
			const tag = plan.kind === "cases" ? `${at}.${plan.tag}` : "";
			return plan.kind !== "cases" || tag === path
				? {}
				: { [tag]: drafts[tag], ...casesAround(plan.cases.get(String(drafts[tag])) ?? [], path, drafts, `${at}.`) };
		}),
	);
}

export function hasDates(group: Group): boolean {
	return group.some(([, plan]) => {
		switch (plan.kind) {
			case "moment":
				return true;
			case "text":
				return (plan.attrs["type"] ?? "") in EMPTY;
			case "group":
				return hasDates(plan.fields);
			case "cases":
				return [...plan.cases.values()].some(hasDates);
			default:
				return false;
		}
	});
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
	const has = (path: string, plan: Plan) => path in typed && (typed[path] === undefined || fits(plan, typed[path]));
	function settle(path: string, result: ReturnType<Read>) {
		if ("wrong" in result) {
			wrong[path] = result.wrong;
			return;
		}
		return result.value;
	}
	function text(path: string, plan: Common & Text, from: unknown) {
		const typedHere = has(path, plan);
		const draft = (typedHere ? typed[path] : from) ?? "";
		drafts[path] = plan.kind === "secret" && draft === "" ? Redacted.make("") : plan.kind === "secret" ? draft : String(draft);
		if (!typedHere && (from !== undefined || plan.optional)) {
			return from;
		}
		if (typedHere && typed[path] === undefined) {
			return;
		}
		const blank = String(plan.kind === "secret" ? Redacted.value(drafts[path] as Redacted.Redacted<string>) : draft).trim() === "";
		if (blank && plan.nullable) {
			return null;
		}
		const result = plan.read(drafts[path]);
		if (blank && plan.kind === "secret" && !plan.optional) {
			return settle(path, { wrong: "Required" });
		}
		return blank && plan.optional && "wrong" in result ? undefined : settle(path, result);
	}
	function field(path: string, plan: Plan, from: unknown, home: string): unknown {
		switch (plan.kind) {
			case "constant":
				return plan.optional ? from : plan.value;
			case "group":
				return fields(plan.fields, `${path}.`, from as Values | undefined, `${home}.`);
			case "text":
			case "secret":
				return text(path, plan, from);
			case "cases": {
				const before = from as Values | null | undefined;
				const at = `${path}.${plan.tag}`;
				const tag = at in typed ? typed[at] : before === null ? null : before?.[plan.tag];
				drafts[at] = tag === undefined ? "" : tag;
				if (tag === null) {
					return null;
				}
				const chosen = settle(at, plan.read(tag));
				return chosen === undefined
					? chosen
					: fields(
							plan.cases.get(String(chosen)) ?? [],
							`${path}.`,
							before?.[plan.tag] === tag ? (before ?? undefined) : undefined,
							inCase(home, String(chosen)),
						);
			}
			case "list": {
				const boxes = (has(path, plan) ? typed[path] : ((from as readonly unknown[] | undefined) ?? []).map(String)) as readonly string[];
				drafts[path] = boxes;
				if (!has(path, plan) && from !== undefined) {
					return from;
				}
				const items = boxes.flatMap((box, index) => (box.trim() === "" ? [] : [settle(`${path}.${index}`, plan.item.read(box))]));
				return boxes.some((_, index) => `${path}.${index}` in wrong) ? items : settle(path, plan.read(items));
			}
			case "moment": {
				const draft = has(path, plan) ? typed[path] : from;
				drafts[path] = draft;
				if (!has(path, plan) && draft !== undefined) {
					return from;
				}
				const { date, time } = (draft as TypedMoment | undefined) ?? { date: "", time: "" };
				if (date === "" && time === "" && (plan.optional || plan.nullable)) {
					return plan.nullable ? null : undefined;
				}
				if (isInstant(draft)) {
					return settle(path, plan.read(draft));
				}
				const at = instantOf((draft as TypedMoment | undefined) ?? { date: "", time: "", zone: "UTC" }, plan.utc);
				return settle(path, "wrong" in at ? at : plan.read(at.value));
			}
			case "many": {
				const value = has(path, plan) ? typed[path] : (from ?? (plan.nullable ? null : []));
				drafts[path] = value;
				return settle(path, plan.read(value));
			}
			case "flag":
			case "choice":
			case "own": {
				const value = has(path, plan) ? typed[path] : from;
				drafts[path] = value;
				if (value === null && plan.optional && !plan.nullable) {
					return;
				}
				if (value === undefined && (plan.kind === "flag" || plan.optional || plan.nullable)) {
					return plan.optional ? undefined : plan.nullable ? null : false;
				}
				return has(path, plan) || from === undefined ? settle(path, plan.read(value)) : from;
			}
		}
	}
	function fields(inside: Group, prefix: string, from: Values | undefined, home: string): Values {
		return Object.fromEntries(
			inside.flatMap(([name, plan]) => {
				const path = prefix + name;
				const value = field(path, plan, from === undefined ? defaults[home + name] : from[name], home + name);
				return value === undefined ? [] : [[name, value]];
			}),
		);
	}
	const input = fields(group, "", base, "");
	return { drafts, input, wrong: Object.keys(wrong).length > 0 ? wrong : accepts(input) };
}
