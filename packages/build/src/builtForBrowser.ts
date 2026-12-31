import {
	type Expression,
	isCallExpression,
	isIdentifier,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isSatisfiesExpression,
	type SourceFile,
} from "typescript/ast";
import { exportedVariables } from "#exportedVariables.ts";
import { type ImportedNames, importedNames } from "#importedNames.ts";
import { type FileRegistrations, isServerPath } from "#registrations.ts";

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

interface BrowserPart {
	readonly builder: string;
	readonly from: string;
	readonly home: string;
	readonly list: string;
}

// The exported consts whose value one framework function returns. Server code never reaches the browser bundle, so a list for the
// browser must never import a file under a server folder.
export function builtForBrowser({ builder, from, home, list }: BrowserPart) {
	return (file: string, source: SourceFile): Omit<FileRegistrations, "file"> => {
		const names = importedNames(source, from, builder);
		const found = exportedVariables(source)
			.filter(({ variable }) => calls(variable.initializer, names, builder))
			.map(({ name }) => name);
		return found.length > 0 && isServerPath(file)
			? {
					refusals: [`exports ${found.join(", ")} built by ${builder} in server code, which ${list} never imports; move it to ${home}`],
					registrations: [],
				}
			: { refusals: [], registrations: found };
	};
}
