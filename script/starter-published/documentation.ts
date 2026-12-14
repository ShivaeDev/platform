import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import ts from "typescript";
import { requireThat } from "#package-check/io.ts";
import { checkRuntimeImports } from "#starter-published/checkRuntimeImports.ts";
import { type DocumentedImport, documentedImports, importLabel, importProbe, packageName } from "#starter-published/imports.ts";
import { stylesheetProblems } from "#starter-published/stylesheetProblems.ts";

export const readDocumentation = Effect.fn("Published.readDocumentation")(function* (root: string, versions: Readonly<Record<string, string>>) {
	const fs = yield* FileSystem.FileSystem;
	const entries: DocumentedImport[] = [];
	for (const name of Object.keys(versions)) {
		if (name === "@shivaedev/quality") {
			continue;
		}
		const source = `packages/${name.split("/")[1]}/README.md`;
		entries.push(...documentedImports(yield* fs.readFileString(join(root, source)), source, name));
	}
	const guides = (yield* fs.readDirectory(join(root, "docs/framework"))).filter((name) => name.endsWith(".md")).sort();
	for (const source of [...guides.map((name) => `docs/framework/${name}`), "examples/starter/README.md"]) {
		entries.push(...documentedImports(yield* fs.readFileString(join(root, source)), source));
	}
	for (const entry of entries) {
		yield* requireThat(packageName(entry.specifier) in versions, `${entry.source}: ${entry.specifier} needs a pinned published version`);
	}
	return entries;
});

export const checkDocumentation = Effect.fn("Published.checkDocumentation")(function* (
	consumer: string,
	entries: readonly DocumentedImport[],
	versions: Readonly<Record<string, string>>,
	source = "pinned npm releases",
) {
	const fs = yield* FileSystem.FileSystem;
	const path = join(consumer, "documented-imports.ts");
	const stylesheets = entries.filter(isStylesheet);
	const modules = entries.filter((entry) => !isStylesheet(entry));
	yield* fs.writeFileString(path, modules.map(importProbe).join("\n"));
	const program = yield* Effect.sync(() => probeProgram(path));
	const problems = [...importProblems(program, modules, versions), ...(yield* stylesheetProblems(consumer, stylesheets, versions))];
	yield* requireThat(problems.length === 0, `Published documentation API check failed:\n${problems.join("\n")}`);
	yield* checkRuntimeImports(consumer, runtimeEntries(program, path, modules), versions);
	yield* Effect.log(`Checked ${entries.length} documented imports against ${source}.`);
});

function isStylesheet(entry: DocumentedImport): boolean {
	return entry.name === undefined && entry.specifier.endsWith(".css");
}

function probeProgram(path: string): ts.Program {
	return ts.createProgram([path], {
		module: ts.ModuleKind.ESNext,
		moduleResolution: ts.ModuleResolutionKind.Bundler,
		noEmit: true,
		skipLibCheck: true,
		strict: true,
		target: ts.ScriptTarget.ESNext,
		types: [],
		verbatimModuleSyntax: true,
	});
}

function importProblems(program: ts.Program, entries: readonly DocumentedImport[], versions: Readonly<Record<string, string>>): string[] {
	return ts.getPreEmitDiagnostics(program).map((diagnostic) => {
		const line = diagnostic.file?.getLineAndCharacterOfPosition(diagnostic.start ?? 0).line;
		const entry = line === undefined ? undefined : entries[line];
		const detail = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
		return entry === undefined ? detail : `${importLabel(entry, versions)}: ${detail}`;
	});
}

function runtimeEntries(program: ts.Program, path: string, entries: readonly DocumentedImport[]): DocumentedImport[] {
	const checker = program.getTypeChecker();
	const file = program.getSourceFile(path);
	const module = file === undefined ? undefined : checker.getSymbolAtLocation(file);
	const values = new Set(
		(module === undefined ? [] : checker.getExportsOfModule(module))
			.filter((symbol) => (checker.getAliasedSymbol(symbol).flags & ts.SymbolFlags.Value) !== 0)
			.map((symbol) => symbol.name),
	);
	return entries.filter(
		(entry, index) => entry.name === undefined || entry.typeOnly === false || (entry.typeOnly === undefined && values.has(`entry${index}`)),
	);
}
