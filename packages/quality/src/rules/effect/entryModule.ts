import ts from "typescript";
import type { SourceFile } from "#rule.ts";
import { boundaryReference, moduleBinder } from "#rules/effect/boundaryReference.ts";

const ENTRY_NAME = /(?:^|\/)(?:cli|main|entry|[^/]+-cli)\.[cm]?[jt]sx?$/u;

const RUNNER_HOST = /\.(?:config|test|spec)\.[cm]?[jt]sx?$/u;

export function runMainReference(reference: string | undefined): boolean {
	return /^(?:effect|@effect\/[^.]+)(?:\.[A-Za-z]+)?\.runMain$/u.test(reference ?? "");
}

function exported(node: ts.Node): boolean {
	return (
		ts.isExportAssignment(node)
		|| (ts.canHaveModifiers(node) && (ts.getModifiers(node)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) ?? false))
	);
}

function guard(node: ts.Node, source: ts.SourceFile): boolean {
	if (ts.isPropertyAccessExpression(node)) {
		return ts.isMetaProperty(node.expression) && node.expression.keywordToken === ts.SyntaxKind.ImportKeyword && node.name.text === "main";
	}
	return ts.isBinaryExpression(node) && node.getText(source).replace(/\s/gu, "") === "fileURLToPath(import.meta.url)===process.argv[1]";
}

function definesScript(source: ts.SourceFile, checker: ts.TypeChecker): boolean {
	function called(node: ts.Expression | undefined): boolean {
		return node !== undefined && ts.isCallExpression(node) && (boundaryReference(checker, node.expression)?.endsWith(".defineScript") ?? false);
	}
	return source.statements.some((statement) => {
		if (ts.isVariableStatement(statement)) {
			return statement.declarationList.declarations.some((declaration) => called(declaration.initializer));
		}
		return (ts.isExpressionStatement(statement) || ts.isExportAssignment(statement)) && called(statement.expression);
	});
}

// A module runs as a program when runMain or defineScript starts at its top level or a main-module guard picks it; a runMain inside a function or an export is a helper that hides a runner.
function startsProgram(source: ts.SourceFile, checker: ts.TypeChecker): boolean {
	function runsMain(node: ts.Node): boolean {
		if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "runMain") {
			return true;
		}
		const named = (ts.isPropertyAccessExpression(node) && node.name.text === "runMain") || (ts.isIdentifier(node) && node.text === "runMain");
		return named && (boundaryReference(checker, node)?.endsWith(".runMain") ?? false);
	}
	function visit(node: ts.Node): boolean {
		if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
			return false;
		}
		if (ts.isFunctionLike(node) || exported(node)) {
			return guarded(node);
		}
		return runsMain(node) || guard(node, source) || (ts.forEachChild(node, visit) ?? false);
	}
	function guarded(node: ts.Node): boolean {
		return guard(node, source) || (ts.forEachChild(node, guarded) ?? false);
	}
	return definesScript(source, checker) || visit(source);
}

export function entryModule(path: string, source: ts.SourceFile, checker: ts.TypeChecker): boolean {
	return !RUNNER_HOST.test(path) && (ENTRY_NAME.test(path) || startsProgram(source, checker));
}

export function boundaryEntryPoint(path: string, source: ts.SourceFile, checker: ts.TypeChecker): boolean {
	return RUNNER_HOST.test(path) || entryModule(path, source, checker);
}

export function entryModules(sources: readonly SourceFile[]): ReadonlySet<string> {
	const { checker, parsed } = moduleBinder(sources);
	return new Set([...parsed].flatMap(([path, source]) => (entryModule(path, source, checker) ? [path] : [])));
}

const STARTS = /runMain|defineScript|import\.meta\.(?:main|url)/u;

// A file name alone does not start a program, so a dead main.ts still counts as unused.
export function programs(sources: readonly SourceFile[]): ReadonlySet<string> {
	const { checker, parsed } = moduleBinder(sources.filter((file) => !RUNNER_HOST.test(file.path) && STARTS.test(file.text)));
	return new Set([...parsed].flatMap(([path, source]) => (startsProgram(source, checker) ? [path] : [])));
}
