import {
	type Expression,
	isCallExpression,
	isIdentifier,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isSatisfiesExpression,
	type SourceFile,
} from "@typescript/native/ast";
import { type ExportedVariable, exportedVariables, exportsAnything } from "#exportedVariables.ts";
import { type ImportedNames, importedNames } from "#importedNames.ts";
import { type FileRegistrations, isServerPath } from "#registrations.ts";

const CLIENT_MODULE = "@shivaedev/react/client/module.ts";

function callsClientModule(expression: Expression | undefined, names: ImportedNames): boolean {
	if (expression === undefined) {
		return false;
	}
	if (isParenthesizedExpression(expression) || isSatisfiesExpression(expression)) {
		return callsClientModule(expression.expression, names);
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
				&& callee.name.text === "clientModule";
}

export function isClientModuleFile(file: string): boolean {
	return /[\\/]modules[\\/].+[\\/]client[\\/](?:admin[\\/])?module\.tsx?$/u.test(file);
}

export function clientModulesIn(file: string, source: SourceFile): Omit<FileRegistrations, "file"> {
	const names = importedNames(source, CLIENT_MODULE, "clientModule");
	const found = exportedVariables(source)
		.filter(({ variable }: ExportedVariable) => callsClientModule(variable.initializer, names))
		.map(({ name }) => name);
	// Server code never reaches the browser bundle, so the client's list must never import a file under a server folder.
	if (found.length > 0 && isServerPath(file)) {
		return {
			refusals: [
				`exports ${found.join(", ")} built by clientModule in server code, which the client's module list never imports; move it to the module's client/module.tsx`,
			],
			registrations: [],
		};
	}
	const unfound = found.length === 0 && isClientModuleFile(file) && exportsAnything(source);
	return {
		refusals: unfound
			? [
					`exports no client module, so the client's module list leaves its module out; export the module as a const built by clientModule from ${CLIENT_MODULE}`,
				]
			: [],
		registrations: found,
	};
}
