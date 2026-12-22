import {
	type Expression,
	isBindingElement,
	isElementAccessExpression,
	isExportSpecifier,
	isExpressionWithTypeArguments,
	isHeritageClause,
	isIdentifier,
	isImportDeclaration,
	isInterfaceDeclaration,
	isParameterDeclaration,
	isPropertyAccessExpression,
	isShorthandPropertyAssignment,
	isStringLiteralLikeNode,
	isTypeAliasDeclaration,
	isTypeNode,
	isVariableDeclaration,
	type Node,
} from "@typescript/native/ast";
import { type Checker, SymbolFlags, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { Effect } from "effect";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { Compiler } from "#compiler/service.ts";
import type { SourceFile } from "#rule.ts";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

// Node has these too, but shared code that reads them expects a browser's page and its storage.
const PAGE = new Set(["Navigator", "Storage", "localStorage", "navigator", "sessionStorage"]);

const PORTABLE = new Set(Object.getOwnPropertyNames(globalThis).filter((name) => !PAGE.has(name)));

const DOM = /\/lib\.dom\.[^/]*$/u;

interface Read {
	readonly file: ProgramFile;
	readonly name: string;
	readonly node: Node;
}

function isGlobalThis(expression: Expression | undefined): boolean {
	const node = expression === undefined ? undefined : unwrapped(expression);
	return node !== undefined && isIdentifier(node) && node.text === "globalThis";
}

function takenFromGlobalThis(node: Node): Node | undefined {
	if (isPropertyAccessExpression(node)) {
		return isGlobalThis(node.expression) ? node.name : undefined;
	}
	if (isElementAccessExpression(node)) {
		return isGlobalThis(node.expression) ? node.argumentExpression : undefined;
	}
	if (!isBindingElement(node) || node.dotDotDotToken !== undefined) {
		return undefined;
	}
	const declaration = node.parent.parent;
	return (isVariableDeclaration(declaration) || isParameterDeclaration(declaration)) && isGlobalThis(declaration.initializer)
		? (node.propertyName ?? node.name)
		: undefined;
}

const UNREAD = [isExportSpecifier, isImportDeclaration, isInterfaceDeclaration, isShorthandPropertyAssignment, isTypeAliasDeclaration, isTypeNode];

// Leaves out types, and the names that bind, import or export something rather than read it.
function readable(node: Node): readonly (Node | undefined)[] {
	if (isHeritageClause(node)) {
		return node.types.map((base) => (isExpressionWithTypeArguments(base) ? base.expression : undefined));
	}
	if (UNREAD.some((is) => is(node))) {
		return [];
	}
	if (isPropertyAccessExpression(node)) {
		return [node.expression];
	}
	if (isBindingElement(node)) {
		return [node.initializer, node.name !== undefined && isIdentifier(node.name) ? undefined : node.name];
	}
	const children: Node[] = [];
	node.forEachChild((child) => {
		children.push(child);
	});
	return children;
}

function nameRead(node: Node): Node | undefined {
	if (isShorthandPropertyAssignment(node)) {
		return node.name;
	}
	return isIdentifier(node) ? node : takenFromGlobalThis(node);
}

function readsIn(file: ProgramFile, globals: ReadonlySet<string>): readonly Read[] {
	const reads: Read[] = [];
	function visit(node: Node | undefined): void {
		if (node === undefined) {
			return;
		}
		const name = nameRead(node);
		if (name !== undefined && (isIdentifier(name) || isStringLiteralLikeNode(name)) && globals.has(name.text)) {
			reads.push({ file, name: name.text, node });
		}
		for (const child of readable(node)) {
			visit(child);
		}
	}
	visit(file.tree);
	return reads;
}

function question(checker: Checker, { name, node }: Read) {
	if (isIdentifier(node)) {
		return checker.getSymbolAtLocation.gen(node);
	}
	return isShorthandPropertyAssignment(node) ? checker.getShorthandAssignmentValueSymbol.gen(node) : checker.resolveName.gen(name, SymbolFlags.Value);
}

function declaredByDom(symbol: TypeScriptSymbol | undefined): boolean {
	return symbol?.declarations.some(({ path }) => DOM.test(path)) ?? false;
}

export const browserGlobals = Effect.fn("Imports.browserGlobals")(function* (sources: readonly SourceFile[]) {
	const compiler = yield* Compiler;
	const { compiled, files } = yield* compiler.moduleProgram(sources, "browser");
	const [first] = files;
	if (first === undefined) {
		return [];
	}
	const inScope = compiled.checker.getSymbolsInScope(first.tree, SymbolFlags.Value);
	const globals = new Set(inScope.flatMap((symbol) => (declaredByDom(symbol) && !PORTABLE.has(symbol.name) ? [symbol.name] : [])));
	const reads = files.flatMap((file) => readsIn(file, globals));
	const symbols = compiled.api.batch(...reads.map((read) => question(compiled.checker, read)));
	return reads.flatMap(({ file, name, node }, index) =>
		declaredByDom(symbols[index])
			? [
					{
						...findingAt(
							file,
							node,
							`Shared code uses browser global "${name}". Move browser-dependent code into src/client/ or pass the value into shared code.`,
						),
						subject: name,
					},
				]
			: [],
	);
}, Effect.scoped);
