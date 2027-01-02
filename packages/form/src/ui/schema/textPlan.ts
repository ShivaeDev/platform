import { Redacted, SchemaAST } from "effect";
import { idOf, isWhole, limitOf, unitOf } from "#ui/schema/checks.ts";
import type { Read, TextPlan } from "#ui/schema/Plan.ts";
import { numberReader, reader } from "#ui/schema/reader.ts";

const ONE_LINE = 200;
const EMPTY: Readonly<Record<string, string>> = { date: "Pick a day", time: "Pick a time" };
const INPUT_TYPES: Readonly<Record<string, string>> = { date: "date", email: "email", time: "time", uri: "url" };

type Attrs = TextPlan["attrs"];

export function isText(ast: SchemaAST.AST): boolean {
	return SchemaAST.isString(ast) || SchemaAST.isTemplateLiteral(ast) || (SchemaAST.isLiteral(ast) && typeof ast.literal === "string");
}

export function hasPicker(attrs: Attrs): boolean {
	return (attrs.type ?? "") in EMPTY;
}

function attrsOf(ast: SchemaAST.AST): Attrs {
	const type = INPUT_TYPES[String(SchemaAST.resolve(ast)?.format)];
	const longest = limitOf(ast, "maxLength") ?? (SchemaAST.isString(SchemaAST.toType(ast)) ? limitOf(ast, "maximum") : undefined);
	return { ...(type !== undefined && { type }), ...(longest !== undefined && { maxlength: String(longest) }) };
}

function asked(attrs: Attrs, mayBeBlank: boolean, refusesBlank: boolean): Attrs {
	return {
		autocomplete: attrs.type === "email" ? "email" : "off",
		...attrs,
		...(!mayBeBlank && refusesBlank && { "aria-required": "true" }),
	};
}

export function plainText(attrs: Attrs, read: Read, mayBeBlank: boolean) {
	return { attrs: asked(attrs, mayBeBlank, "wrong" in read("")), kind: "text", read } as const;
}

function numberText(ast: SchemaAST.AST, mayBeBlank: boolean) {
	const read = numberReader(SchemaAST.toType(ast));
	// The number keys of an iPhone have no minus, so a number that may be below zero gets all keys.
	const keys = "wrong" in read("-1") ? undefined : "text";
	return isWhole(ast)
		? plainText({ inputmode: keys ?? "numeric", step: "1" }, read, mayBeBlank)
		: // Much of Europe types 7,5, while 1,000 is a thousand.
			plainText({ inputmode: keys ?? "decimal" }, (draft) => read(String(draft).replace(/,(?!\d{3}$)/u, ".")), mayBeBlank);
}

function wordsText(ast: SchemaAST.AST, mayBeBlank: boolean) {
	const { maxlength, ...rest } = attrsOf(ast);
	const decode = reader(SchemaAST.isString(SchemaAST.toEncoded(ast)) ? ast : SchemaAST.toType(ast));
	const empty = EMPTY[rest.type ?? ""];
	const read: Read = empty === undefined ? decode : (draft) => (draft === "" ? { wrong: empty } : decode(draft));
	return { ...plainText(rest, read, mayBeBlank), long: !("type" in rest) && Number(maxlength) > ONE_LINE };
}

function secretReader(ast: SchemaAST.AST): Read {
	const whole = reader(ast);
	const [text] = SchemaAST.isDeclaration(ast) ? ast.typeParameters : [];
	const inside = text === undefined ? undefined : reader(text);
	return (draft) => {
		const found = inside !== undefined && Redacted.isRedacted(draft) ? inside(Redacted.value(draft)) : undefined;
		return found !== undefined && "wrong" in found ? found : whole(draft);
	};
}

export function textPlan(ast: SchemaAST.AST, mayBeBlank: boolean): TextPlan | undefined {
	const typed = SchemaAST.toType(ast);
	const unit = unitOf(ast);
	if (SchemaAST.isNumber(typed)) {
		return { ...numberText(ast, mayBeBlank), long: false, unit };
	}
	if (isText(typed)) {
		return { ...wordsText(ast, mayBeBlank), unit };
	}
	return idOf(ast) === "effect/schema/Redacted"
		? { attrs: asked({ type: "password" }, mayBeBlank, true), kind: "secret", long: false, read: secretReader(typed), unit }
		: undefined;
}
