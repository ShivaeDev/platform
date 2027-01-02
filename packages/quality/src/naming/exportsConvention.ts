import { isCallExpression, isIdentifier, isVariableStatement, type SourceFile } from "typescript/ast";
import { ownExports } from "#naming/ownExports.ts";
import { importBindings, importedValue } from "#rules/stories/importBindings.ts";
import { unwrapped } from "#rules/stories/syntax.ts";

// Build finds these files by their place, so their names may repeat a folder.
const MODULE = "@shivaedev/contract/operation.ts";
const BUILDERS: ReadonlySet<string> = new Set(["command", "query"]);

export function exportsConvention(source: SourceFile): boolean {
	const [only, ...others] = ownExports(source);
	if (only?.kind !== "value" || others.length > 0) {
		return false;
	}
	const bindings = importBindings(source);
	return source.statements
		.filter(isVariableStatement)
		.flatMap(({ declarationList }) => [...declarationList.declarations])
		.some(({ initializer, name }) => {
			const value = initializer === undefined ? undefined : unwrapped(initializer);
			if (!(value !== undefined && isCallExpression(value) && isIdentifier(name) && name.text === only.name)) {
				return false;
			}
			const called = importedValue(value.expression, bindings);
			return called?.module === MODULE && BUILDERS.has(called.imported);
		});
}
