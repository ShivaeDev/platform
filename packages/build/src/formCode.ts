import { Codegen } from "effect";
import type { DeclaredClass, Field, WireForm } from "#facts.ts";
import { importOf } from "#importOf.ts";

export const SCHEMA = importOf("effect", "Schema");

type Classes = ReadonlyMap<DeclaredClass, Codegen.Import>;

function schema(file: Codegen.Module, member: string, ...inner: readonly Codegen.CodeHole[]): Codegen.Fragment {
	const binding = file.addImport(SCHEMA);
	return inner.length === 0 ? Codegen.code`${binding}.${member}` : Codegen.code`${binding}.${member}(${inner})`;
}

function mutableWhen(file: Codegen.Module, mutable: boolean, inner: Codegen.Fragment): Codegen.Fragment {
	return mutable ? schema(file, "mutable", inner) : inner;
}

function fieldCode(field: Field, file: Codegen.Module, classes: Classes): Codegen.Fragment {
	const value = formCode(field.form, file, classes);
	const optional = field.optional ? schema(file, "optionalKey", value) : value;
	return Codegen.code`${Codegen.propertyKey(field.name)}: ${field.mutable ? schema(file, "mutableKey", optional) : optional}`;
}

// A class the plan could not import is refused before anything is written, so a class missing from `classes` never reaches a file.
function classCode(declared: DeclaredClass, file: Codegen.Module, classes: Classes): Codegen.Fragment {
	const imported = classes.get(declared);
	return Codegen.code`${imported === undefined ? declared.className : file.addImport(imported)}`;
}

export function formCode(form: WireForm, file: Codegen.Module, classes: Classes): Codegen.Fragment {
	function inner(each: WireForm) {
		return formCode(each, file, classes);
	}
	switch (form.form) {
		case "primitive":
			return schema(file, form.primitive);
		case "literals":
			return form.values.length === 1
				? schema(file, "Literal", Codegen.literal(form.values[0]))
				: schema(file, "Literals", `[${form.values.map(Codegen.literal).join(", ")}]`);
		case "array":
			return mutableWhen(file, form.mutable, schema(file, "Array", inner(form.item)));
		case "tuple":
			return mutableWhen(file, form.mutable, schema(file, "Tuple", "[", Codegen.join(form.elements.map(inner), ", "), "]"));
		case "struct":
			return form.fields.length === 0
				? schema(file, "Struct", "{}")
				: schema(
						file,
						"Struct",
						"{ ",
						Codegen.join(
							form.fields.map((field) => fieldCode(field, file, classes)),
							", ",
						),
						" }",
					);
		case "record": {
			// Schema.Record drops a key its key schema rejects; the check makes the encoder fail on it instead.
			const value = form.mutable ? schema(file, "mutableKey", inner(form.value)) : inner(form.value);
			const record = schema(file, "Record", inner(form.key), ", ", value);
			return form.key.form === "exported" ? Codegen.code`${record}.check(${schema(file, "isPropertyNames", inner(form.key))})` : record;
		}
		case "union":
			return schema(file, "Union", "[", Codegen.join(form.members.map(inner), ", "), "]");
		case "nullOr":
			return schema(file, "NullOr", inner(form.inner));
		case "option":
			return schema(file, "Option", inner(form.inner));
		case "exported":
			return classCode(form.declared, file, classes);
	}
}
