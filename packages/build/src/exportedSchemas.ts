import { type Checker, type Program, SymbolFlags, type Type, type Symbol as TypeScriptSymbol } from "typescript/sync";
import { isBranded } from "#brandForm.ts";
import type { DeclaredClass } from "#facts.ts";
import { sameMembers } from "#sameMembers.ts";
import { declaredAs, exportsOf } from "#typeReading.ts";

interface ExportedSchema {
	readonly declared: DeclaredClass;
	readonly type: Type;
}

// A schema re-exported under another name is imported by the name its declaring file exports it as.
function schemaOf(checker: Checker, symbol: TypeScriptSymbol): ExportedSchema | undefined {
	const declaration = symbol.valueDeclaration?.resolve();
	const value = declaration === undefined || !(symbol.flags & SymbolFlags.Variable) ? undefined : checker.getTypeOfSymbol(symbol);
	const decoded = value?.getProperty("Type");
	if (declaration === undefined || decoded === undefined || value?.getProperty("ast") === undefined) {
		return undefined;
	}
	const declared = declaredAs(checker, symbol, declaration);
	return declared === undefined ? undefined : { declared, type: checker.getTypeOfSymbol(decoded) };
}

const PACKAGE_OF = /^.*\/node_modules\/(?:@[^/]+\/)?[^/]+\//u;
const SLOW_TO_READ = /\/node_modules\/@?effect\//u;

function packageFiles(program: Program, reached: readonly string[]): readonly string[] {
	const packages = new Set(reached.flatMap((file) => PACKAGE_OF.exec(file)?.[0] ?? []));
	return program.getSourceFileNames().filter((file) => !SLOW_TO_READ.test(file) && packages.has(PACKAGE_OF.exec(file)?.[0] ?? ""));
}

export function exportedSchemas(
	checker: Checker,
	program: Program,
	reached: readonly string[],
): (members: readonly Type[]) => readonly DeclaredClass[] {
	function lookup(files: () => readonly string[]) {
		let found: readonly ExportedSchema[] | undefined;
		return (members: readonly Type[]) => {
			if (found === undefined) {
				const sources = files().flatMap((file) => program.getSourceFile(file) ?? []);
				const symbols = new Set(sources.flatMap((source) => exportsOf(checker, source).map(([, symbol]) => symbol)));
				found = [...symbols].flatMap((symbol) => schemaOf(checker, symbol) ?? []);
			}
			return found.flatMap((schema) =>
				sameMembers(checker, schema.type.isUnionType() ? schema.type.getTypes() : [schema.type], members) ? [schema.declared] : [],
			);
		};
	}
	const inReached = lookup(() => reached);
	const inPackages = lookup(() => packageFiles(program, reached));
	return (members) => {
		const own = inReached(members);
		// Only a brand names its schema, which a package's service can return from a file that the project never imports. A template such as `${number}:${number}` can mean something else in the application.
		return own.length > 0 || !members.every(isBranded) ? own : inPackages(members);
	};
}
