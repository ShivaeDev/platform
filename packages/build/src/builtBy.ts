import {
	type Expression,
	isCallExpression,
	isIdentifier,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isSatisfiesExpression,
	type SourceFile,
} from "@typescript/native/ast";
import { type ExportedVariable, exportedVariables } from "#exportedVariables.ts";
import { type ImportedNames, importedNames } from "#importedNames.ts";

function calls(expression: Expression | undefined, names: ImportedNames, builder: string): boolean {
	if (expression === undefined) {
		return false;
	}
	if (isParenthesizedExpression(expression) || isSatisfiesExpression(expression)) {
		return calls(expression.expression, names, builder);
	}
	if (!isCallExpression(expression)) {
		return false;
	}
	const callee = expression.expression;
	return isIdentifier(callee)
		? names.named.has(callee.text)
		: isPropertyAccessExpression(callee)
				&& isIdentifier(callee.expression)
				&& names.namespaces.has(callee.expression.text)
				&& callee.name.text === builder;
}

// The names of the exported consts whose value one framework function returns.
export function builtBy(source: SourceFile, module: string, builder: string): readonly string[] {
	const names = importedNames(source, module, builder);
	return exportedVariables(source)
		.filter(({ variable }: ExportedVariable) => calls(variable.initializer, names, builder))
		.map(({ name }) => name);
}
