import { isCallExpression, isIdentifier, isVariableStatement, type SourceFile } from "@typescript/native/ast";
import { ownExports } from "#naming/ownExports.ts";
import { importBindings, importedValue } from "#ts7/rules/stories/importBindings.ts";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

// Build and the client's module list find these files by their place, so their names may repeat a folder.
const CONVENTIONS: ReadonlyMap<string, readonly string[]> = new Map([
	["@shivaedev/contract/operation.ts", ["command", "query"]],
	["@shivaedev/react/client/module.ts", ["clientModule"]],
]);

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
			return called !== undefined && CONVENTIONS.get(called.module)?.includes(called.imported) === true;
		});
}
