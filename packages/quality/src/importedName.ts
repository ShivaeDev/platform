import { type Expression, isIdentifier, isPropertyAccessExpression } from "@typescript/native/ast";
import { type ImportBinding, importBindings, importedValue } from "#ts7/rules/stories/importBindings.ts";

// A member of a default import counts as the module's own export, because Node's modules and esbuild give their namespace as the default.
export function importedName(expression: Expression): ImportBinding | undefined {
	const bindings = importBindings(expression.getSourceFile());
	const library =
		isPropertyAccessExpression(expression) && isIdentifier(expression.expression) ? bindings.get(expression.expression.text) : undefined;
	return isPropertyAccessExpression(expression) && library?.imported === "default"
		? { imported: expression.name.text, module: library.module }
		: importedValue(expression, bindings);
}
