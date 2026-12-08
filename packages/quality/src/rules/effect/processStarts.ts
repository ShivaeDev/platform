import ts from "typescript";
import { inTestSupport } from "#naming/unsafeFolders.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { parseAlone, parses } from "#rules/parse.ts";

const UNCHECKED_FILE = /\.(?:config|test|spec)\.[cm]?[jt]sx?$|\.d\.[cm]?ts$/u;

const NODE_CHILD_PROCESS = /^(?:node:)?child_process$/u;

const EFFECT_PROCESS = /^effect\/(?:unstable\/)?process$/u;

const EFFECT_CHILD_PROCESS = /^effect\/(?:unstable\/)?process\/ChildProcess$/u;

const MENTIONS = /child_process|ChildProcess/u;

const REPAIR =
	"Run it with runCommand or commandOutput from @shivaedev/command/runCommand.ts, or startCommand when the caller works or sends signals while the child runs; inherit and interactive share the terminal. A long-lived child, such as a server, a watcher or a supervised worker, runs through startCommand too and reads its stdout and stderr line streams while it runs.";

function named(clause: ts.ImportClause | undefined, name: string): boolean {
	const bindings = clause?.namedBindings;
	if (clause === undefined || clause.isTypeOnly || bindings === undefined) {
		return false;
	}
	return (
		ts.isNamespaceImport(bindings) || bindings.elements.some((element) => !element.isTypeOnly && (element.propertyName ?? element.name).text === name)
	);
}

function valueBinding(clause: ts.ImportClause | undefined): boolean {
	if (clause === undefined) {
		return true;
	}
	if (clause.isTypeOnly) {
		return false;
	}
	const bindings = clause.namedBindings;
	return (
		clause.name !== undefined || bindings === undefined || ts.isNamespaceImport(bindings) || bindings.elements.some((element) => !element.isTypeOnly)
	);
}

function startedBy(specifier: string, clause: ts.ImportClause | undefined): string | undefined {
	if (NODE_CHILD_PROCESS.test(specifier) || EFFECT_CHILD_PROCESS.test(specifier)) {
		return valueBinding(clause) ? specifier : undefined;
	}
	return EFFECT_PROCESS.test(specifier) && named(clause, "ChildProcess") ? `ChildProcess from ${specifier}` : undefined;
}

function loaded(node: ts.Node): string | undefined {
	if (!ts.isCallExpression(node)) {
		return undefined;
	}
	const [argument] = node.arguments;
	const dynamic = node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === "require");
	return dynamic && argument !== undefined && ts.isStringLiteralLike(argument) && NODE_CHILD_PROCESS.test(argument.text) ? argument.text : undefined;
}

function declared(node: ts.ImportDeclaration | ts.ExportDeclaration): string | undefined {
	const specifier = node.moduleSpecifier;
	if (specifier === undefined || !ts.isStringLiteral(specifier)) {
		return undefined;
	}
	if (ts.isImportDeclaration(node)) {
		return startedBy(specifier.text, node.importClause);
	}
	return !node.isTypeOnly && NODE_CHILD_PROCESS.test(specifier.text) ? specifier.text : undefined;
}

function moduleFindings(file: SourceFile): readonly Finding[] {
	const parsed = parseAlone(file);
	if (parsed === undefined) {
		return [];
	}
	const source: ts.SourceFile = parsed;
	const found: Finding[] = [];
	function report(node: ts.Node, what: string) {
		found.push({
			file: file.path,
			line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
			message: `This module starts a child process itself through ${what}. ${REPAIR}`,
		});
	}
	function visit(node: ts.Node) {
		if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
			const what = declared(node);
			if (what !== undefined) {
				report(node, what);
			}
			return;
		}
		const dynamic = loaded(node);
		if (dynamic !== undefined) {
			report(node, dynamic);
		}
		ts.forEachChild(node, visit);
	}
	ts.forEachChild(source, visit);
	return found;
}

function checked(file: SourceFile): boolean {
	return parses(file) && !UNCHECKED_FILE.test(file.path) && !inTestSupport(file.path) && MENTIONS.test(file.text);
}

export const processStarts = defineRule({
	check: (inputs) => inputs.sources.filter(checked).flatMap(moduleFindings),
	description:
		"Start child processes through @shivaedev/command, the one runner with typed exit failures, scoped lifetimes and interruption that stops the child. The rule reports a value import of node:child_process, including require and dynamic import, and a value import of ChildProcess from effect/process or effect/unstable/process, which builds the command a spawner starts. Type-only imports, ChildProcessSpawner alone, test-support/ kits, tests and tool configs are accepted. adapters/ are checked: a library adapter needs no second runner. A long-lived child, such as a server, a watcher or a supervised worker, runs through startCommand too and reads its stdout and stderr line streams while it runs.",
	id: "effect/process-starts",
});
