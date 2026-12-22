import {
	canHaveModifiers,
	type Expression,
	isBinaryExpression,
	isCallExpression,
	isExportAssignment,
	isExportDeclaration,
	isExpressionStatement,
	isIdentifier,
	isImportDeclaration,
	isMetaProperty,
	isPropertyAccessExpression,
	isVariableStatement,
	type Node,
	SyntaxKind,
	type SourceFile as TypeScriptSourceFile,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { Effect } from "effect";
import { isFunctionLike } from "#compiler/nodes.ts";
import type { ProgramFile } from "#compiler/programFiles.ts";
import { readModules } from "#compiler/readModules.ts";
import type { SourceFile } from "#rule.ts";
import { boundaryReference } from "#rules/effect/boundaryReference.ts";

const ENTRY_NAME = /(?:^|\/)(?:cli|main|entry|[^/]+-cli)\.[cm]?[jt]sx?$/u;

const RUNNER_HOST = /\.(?:config|test|spec)\.[cm]?[jt]sx?$/u;

export function runMainReference(reference: string | undefined): boolean {
	return /^(?:effect|@effect\/[^.]+)(?:\.[A-Za-z]+)?\.runMain$/u.test(reference ?? "");
}

function exported(node: Node): boolean {
	return (
		isExportAssignment(node)
		|| (canHaveModifiers(node) && (node.getModifiers()?.some((modifier) => modifier.kind === SyntaxKind.ExportKeyword) ?? false))
	);
}

function guard(node: Node, source: TypeScriptSourceFile): boolean {
	if (isPropertyAccessExpression(node)) {
		return isMetaProperty(node.expression) && node.expression.keywordToken === SyntaxKind.ImportKeyword && node.name.text === "main";
	}
	return isBinaryExpression(node) && node.getText(source).replace(/\s/gu, "") === "fileURLToPath(import.meta.url)===process.argv[1]";
}

function definesScript(source: TypeScriptSourceFile, checker: Checker): boolean {
	function called(node: Expression | undefined): boolean {
		return node !== undefined && isCallExpression(node) && (boundaryReference(checker, node.expression)?.endsWith(".defineScript") ?? false);
	}
	return source.statements.some((statement) => {
		if (isVariableStatement(statement)) {
			return statement.declarationList.declarations.some((declaration) => called(declaration.initializer));
		}
		return (isExpressionStatement(statement) || isExportAssignment(statement)) && called(statement.expression);
	});
}

// A module runs as a program when runMain or defineScript starts at its top level or a main-module guard picks it; a runMain inside a function or an export is a helper that hides a runner.
function startsProgram(source: TypeScriptSourceFile, checker: Checker): boolean {
	function runsMain(node: Node): boolean {
		if (isCallExpression(node) && isIdentifier(node.expression) && node.expression.text === "runMain") {
			return true;
		}
		const named = (isPropertyAccessExpression(node) && node.name.text === "runMain") || (isIdentifier(node) && node.text === "runMain");
		return named && (boundaryReference(checker, node)?.endsWith(".runMain") ?? false);
	}
	function visit(node: Node): boolean {
		if (isImportDeclaration(node) || isExportDeclaration(node)) {
			return false;
		}
		if (isFunctionLike(node) || exported(node)) {
			return guarded(node);
		}
		return runsMain(node) || guard(node, source) || (node.forEachChild(visit) ?? false);
	}
	function guarded(node: Node): boolean {
		return guard(node, source) || (node.forEachChild(guarded) ?? false);
	}
	return definesScript(source, checker) || visit(source);
}

export function boundaryEntryPoint({ path, tree }: ProgramFile, checker: Checker): boolean {
	return RUNNER_HOST.test(path) || ENTRY_NAME.test(path) || startsProgram(tree, checker);
}

const STARTS = /runMain|defineScript|import\.meta\.(?:main|url)/u;

// A file name alone does not start a program, so a dead main.ts still counts as unused.
export function programs(root: string, sources: readonly SourceFile[]) {
	return readModules(
		root,
		sources.filter((file) => !RUNNER_HOST.test(file.path) && STARTS.test(file.text)),
		(files, { checker }) => files.flatMap(({ path, tree }) => (startsProgram(tree, checker) ? [path] : [])),
	);
}

export function entryModules(root: string, sources: readonly SourceFile[]) {
	return Effect.map(
		programs(root, sources),
		(started): ReadonlySet<string> =>
			new Set([...sources.flatMap(({ path }) => (ENTRY_NAME.test(path) && !RUNNER_HOST.test(path) ? [path] : [])), ...started]),
	);
}
