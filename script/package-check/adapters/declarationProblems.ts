import { join } from "node:path";
import { isStringLiteral } from "@typescript/native/ast";
import {
	API,
	type Checker,
	formatDiagnostics,
	type Program,
	SymbolFlags,
	TypeFlags,
	type Symbol as TypeScriptSymbol,
} from "@typescript/native/async";
import { Effect } from "effect";
import { undeclaredNames } from "#package-check/adapters/undeclaredNames.ts";

const CONFIGS = ["tsconfig.json", "tsconfig.nodenext.json"];

const DECLARED = SymbolFlags.TypeAlias | SymbolFlags.Interface | SymbolFlags.Class | SymbolFlags.Enum;

const OWN_PACKAGE = /\/node_modules\/@shivaedev\//u;

// The synchronous API would hold up the other consumers' checks while one waits for its compiler.
const startedCompiler = Effect.acquireRelease(
	Effect.sync(() => new API()),
	(api) => Effect.promise(() => api.close()),
);

// Third-party declarations are left out: some fail the consumer's strict options, and Platform cannot fix them.
function owned(file: string): boolean {
	return !file.includes("/node_modules/") || OWN_PACKAGE.test(file);
}

async function readsAsAny(checker: Checker, exported: TypeScriptSymbol): Promise<boolean> {
	const symbol = exported.flags & SymbolFlags.Alias ? await checker.getAliasedSymbol(exported) : exported;
	const types = await Promise.all([
		symbol.flags & SymbolFlags.Value ? checker.getTypeOfSymbol(symbol) : undefined,
		symbol.flags & DECLARED ? checker.getDeclaredTypeOfSymbol(symbol) : undefined,
	]);
	return types.some((type) => type !== undefined && (type.flags & TypeFlags.Any) !== 0);
}

async function anyExports(program: Program, entries: string): Promise<string[]> {
	const { checker } = program.getProject();
	const specifiers = (await program.getSourceFile(entries))?.imports.filter(isStringLiteral) ?? [];
	const problems = await Promise.all(
		specifiers.map(async (specifier) => {
			const module = await checker.getSymbolAtLocation(specifier);
			const exported = module === undefined ? [] : await checker.getExportsOfModule(module);
			const broken = await Promise.all(exported.map((symbol) => readsAsAny(checker, symbol)));
			return exported.filter((_, index) => broken[index]).map(({ name }) => `${specifier.text} exports ${name} as any`);
		}),
	);
	return problems.flat();
}

async function problemsUnder(api: API, consumer: string, config: string): Promise<string[]> {
	const { errors, fileNames, options } = await api.parseConfigFile(join(consumer, config));
	const program = await api.createProgram(fileNames, { ...options, skipLibCheck: false });
	const files = (await program.getSourceFileNames()).filter(owned);
	const diagnostics = await Promise.all([
		program.getProgramDiagnostics(),
		program.getSyntacticDiagnostics(files),
		program.getSemanticDiagnostics(files),
	]);
	const found = [...errors, ...diagnostics.flat()];
	const problems = found.length === 0 ? [] : [`${config}:\n${formatDiagnostics(found, program)}`];
	const declarations = files.filter((file) => OWN_PACKAGE.test(file) && file.endsWith(".d.ts"));
	const unreported = [...(await undeclaredNames(program, declarations)), ...(await anyExports(program, join(consumer, "entries.ts")))];
	return [...problems, ...unreported.map((problem) => `${config}: ${problem}`)];
}

async function problemsOf(api: API, consumer: string): Promise<string[]> {
	const problems: string[] = [];
	for (const config of CONFIGS) {
		problems.push(...(await problemsUnder(api, consumer, config)));
	}
	return problems;
}

export const declarationProblems = Effect.fn("Packed.declarationProblems")(function* (consumer: string) {
	const api = yield* startedCompiler;
	return yield* Effect.tryPromise({
		catch: (cause) => new Error(`TypeScript could not check ${consumer}`, { cause }),
		try: () => problemsOf(api, consumer),
	});
}, Effect.scoped);
