import { Predicate, SchemaAST } from "effect";
import type { CasesPlan, Group, Plan } from "#ui/schema/Plan.ts";

// A brand stands beside what the schema checks and not in it, so it is read from the schema as somebody wrote it. A schema is a class or an object.
function at(schema: unknown, name: string): unknown {
	return Predicate.hasProperty(schema, name) ? schema[name] : undefined;
}

function membersOf(schema: unknown): readonly unknown[] {
	const members = at(schema, "members") ?? Object.values(at(schema, "cases") ?? {});
	return Array.isArray(members) && members.length > 0 ? members.map(insideOf).flatMap(membersOf) : [schema];
}

function isNothing(schema: unknown): boolean {
	const ast = at(schema, "ast");
	return SchemaAST.isAST(ast) && (SchemaAST.isNull(ast) || SchemaAST.isUndefined(ast));
}

// Without what stands around a schema, such as `optional`, a default or `NullOr`, in the same steps as the type `Bare`.
function insideOf(schema: unknown): unknown {
	if (typeof at(schema, "identifier") === "string") {
		return schema;
	}
	const within = at(schema, "schema") ?? at(schema, "to");
	if (within !== undefined) {
		return insideOf(within);
	}
	const real = at(schema, "members") === undefined ? [] : membersOf(schema).filter((member) => !isNothing(member));
	return real.length === 1 ? real[0] : schema;
}

function itemOf(schema: unknown): unknown {
	return at(schema, "value") ?? at(schema, "item");
}

export function brandOf(schema: unknown): string | undefined {
	const inside = insideOf(schema);
	const brand = at(inside, "identifier");
	if (typeof brand === "string") {
		return brand;
	}
	return itemOf(inside) === undefined ? undefined : brandOf(itemOf(inside));
}

function casesWithBrands(plan: CasesPlan, schema: unknown): CasesPlan["cases"] {
	const structs = membersOf(insideOf(schema)).filter((member) => !isNothing(member));
	return new Map([...plan.cases].map(([tag, group], index) => [tag, withBrands(group, structs[index])]));
}

function branded(plan: Plan, schema: unknown): Plan {
	if (plan.kind === "group") {
		return { ...plan, fields: withBrands(plan.fields, schema) };
	}
	if (plan.kind === "rows") {
		const item = itemOf(insideOf(schema));
		const { row } = plan;
		return { ...plan, row: row.kind === "group" ? { ...row, fields: withBrands(row.fields, item) } : { ...row, cases: casesWithBrands(row, item) } };
	}
	if (plan.kind === "cases") {
		return { ...plan, cases: casesWithBrands(plan, schema) };
	}
	const brand = brandOf(schema);
	return brand === undefined ? plan : { ...plan, brand };
}

export function withBrands(group: Group, schema: unknown): Group {
	const fields = at(insideOf(schema), "fields");
	return group.map(([name, plan]) => [name, branded(plan, at(fields, name))]);
}
