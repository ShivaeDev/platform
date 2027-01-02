import type { SchemaAST } from "effect";
import { isSensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { idOf } from "#ui/schema/checks.ts";
import type { Plan } from "#ui/schema/Plan.ts";

// Whether a value that the form keeps in one piece holds a password anywhere, such as the headers of a webhook.
function secretIn(ast: SchemaAST.AST, above: readonly SchemaAST.AST[] = []): boolean {
	if (above.includes(ast)) {
		return false;
	}
	const inside = [...above, ast];
	function within(parts: readonly SchemaAST.AST[]) {
		return parts.some((part) => secretIn(part, inside));
	}
	switch (ast._tag) {
		case "Arrays":
			return within([...ast.elements, ...ast.rest]);
		case "Declaration":
			return idOf(ast) === "effect/schema/Redacted" || within(ast.typeParameters);
		case "Objects":
			return (
				ast.propertySignatures.some(({ name }) => isSensitiveKey(String(name)))
				|| within([...ast.propertySignatures, ...ast.indexSignatures].map(({ type }) => type))
			);
		case "Suspend":
			return within([ast.thunk()]);
		case "Union":
			return within(ast.types);
		default:
			return false;
	}
}

export function holdsSecret(plan: Plan): boolean {
	switch (plan.kind) {
		case "secret":
			return true;
		case "group":
			return plan.fields.some(([name, field]) => isSensitiveKey(name) || holdsSecret(field));
		case "cases":
			return [...plan.cases.values()].flat().some(([name, field]) => isSensitiveKey(name) || holdsSecret(field));
		case "rows":
			return holdsSecret(plan.row);
		case "list":
			return holdsSecret({ ...plan, ...plan.item });
		default:
			return "ast" in plan && secretIn(plan.ast);
	}
}
