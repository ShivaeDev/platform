import { type ImportDeclaration, isImportDeclaration, isNamedImports, isStringLiteral } from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import type { MarkdownLine } from "#docs/markdownLines.ts";
import type { DocumentedImport } from "#docs/proseImports.ts";

const CODE_LANGUAGES: ReadonlySet<string> = new Set(["js", "jsx", "mjs", "mts", "ts", "tsx", "typescript"]);

function codeBlocks(lines: readonly MarkdownLine[]): ReadonlyArray<{ readonly first: number; readonly text: string }> {
	const blocks: Array<{ first: number; text: string[] }> = [];
	for (const [index, line] of lines.entries()) {
		if (!(line.kind === "code" && CODE_LANGUAGES.has(line.language))) {
			continue;
		}
		const last = blocks.at(-1);
		if (last !== undefined && lines[index - 1]?.kind === "code") {
			last.text.push(line.text);
		} else {
			blocks.push({ first: line.number, text: [line.text] });
		}
	}
	return blocks.map((block) => ({ first: block.first, text: block.text.join("\n") }));
}

function importsOf({ importClause, moduleSpecifier }: ImportDeclaration, line: number): readonly DocumentedImport[] {
	if (!isStringLiteral(moduleSpecifier)) {
		return [];
	}
	const specifier = moduleSpecifier.text;
	const named = importClause?.namedBindings;
	return [
		{ line, specifier },
		...(importClause?.name === undefined ? [] : [{ line, name: "default", specifier }]),
		...(named !== undefined && isNamedImports(named) ? named.elements : []).map(({ name, propertyName }) => ({
			line,
			name: (propertyName ?? name).text,
			specifier,
		})),
	];
}

export interface MarkdownDocument {
	readonly file: string;
	readonly lines: readonly MarkdownLine[];
}

// Every document is read together, because each request waits for the compiler's process.
export const codeImports = Effect.fn("Docs.codeImports")(function* (documents: readonly MarkdownDocument[]) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(
		documents.flatMap(({ file, lines }) => codeBlocks(lines).map((block) => ({ ...block, file, path: `${file}#${block.first}.tsx` }))),
	);
	const found = [...trees].flatMap(([{ file, first }, tree]) =>
		tree.statements
			.filter(isImportDeclaration)
			.flatMap((statement) => importsOf(statement, first + tree.getLineAndCharacterOfPosition(statement.getStart(tree)).line))
			.map((entry) => ({ ...entry, file })),
	);
	return Map.groupBy(found, ({ file }) => file);
});
