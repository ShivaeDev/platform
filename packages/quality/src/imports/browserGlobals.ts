import { type Identifier, isIdentifier, isPropertyAccessExpression, isTypeNode, type Node } from "@typescript/native/ast";
import { SymbolFlags, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { Effect } from "effect";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { Compiler } from "#compiler/service.ts";
import type { SourceFile } from "#rule.ts";

// Node has these too, but shared code that reads them expects a browser's page and its storage.
const PAGE = new Set(["localStorage", "navigator", "sessionStorage"]);

const PORTABLE = new Set(Object.getOwnPropertyNames(globalThis).filter((name) => !PAGE.has(name)));

const DOM = /\/lib\.dom\.[^/]*$/u;

interface Read {
	readonly file: ProgramFile;
	readonly node: Identifier;
}

function isMember(node: Identifier): boolean {
	const { parent } = node;
	return isPropertyAccessExpression(parent) && parent.name === node && parent.expression.getText() !== "globalThis";
}

function readsIn(file: ProgramFile, globals: ReadonlySet<string>): readonly Read[] {
	const reads: Read[] = [];
	function visit(node: Node): void {
		if (isTypeNode(node)) {
			return;
		}
		if (isIdentifier(node) && globals.has(node.text) && !isMember(node)) {
			reads.push({ file, node });
		}
		node.forEachChild(visit);
	}
	visit(file.tree);
	return reads;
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
	const symbols = compiled.checker.getSymbolAtLocation(reads.map(({ node }) => node));
	return reads.flatMap(({ file, node }, index) =>
		declaredByDom(symbols[index])
			? [
					{
						...findingAt(
							file,
							node,
							`Shared code uses browser global "${node.text}". Move browser-dependent code into src/client/ or pass the value into shared code.`,
						),
						subject: node.text,
					},
				]
			: [],
	);
}, Effect.scoped);
