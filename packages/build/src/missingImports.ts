import { isInterfaceDeclaration, isTypeAliasDeclaration } from "@typescript/native/ast";
import { type Checker, type Type, TypeFlags, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import type { ModuleProgram } from "#compiler/moduleProgram.ts";
import { type Mentioned, type MissingImport, mentionedIn } from "#mentionedIn.ts";
import { reachedFiles } from "#reachedFiles.ts";

export function unresolved({ file, specifier }: MissingImport): string {
	return `but ${file} imports from "${specifier}", which resolves to nothing; write that file or correct the import`;
}

function typesNamedBy(checker: Checker, read: Map<string, Mentioned>, symbol: TypeScriptSymbol): readonly Mentioned[] {
	return symbol.declarations
		.filter(({ path }) => !path.includes("/node_modules/"))
		.flatMap((handle) => {
			const key = `${handle.path}\u0000${handle.index}`;
			const known = read.get(key);
			if (known !== undefined) {
				return [known];
			}
			const declaration = handle.resolve();
			if (declaration === undefined || !(isInterfaceDeclaration(declaration) || isTypeAliasDeclaration(declaration))) {
				return [];
			}
			const found = mentionedIn(checker, declaration);
			read.set(key, found);
			return [found];
		});
}

function isUnknownOrItsKeys(type: Type): boolean {
	return type.isUnionType() ? type.getTypes().some(({ flags }) => (flags & TypeFlags.ESSymbol) !== 0) : (type.flags & TypeFlags.Any) !== 0;
}

// TypeScript drops an unknown base type and an unknown key without a word, so only the declarations of a type still name what it
// lost. A type that became any keeps no declaration, so the imports of the files behind the operation answer for it.
export function missingImports({ checker, files }: ModuleProgram, generated: string) {
	const read = new Map<string, Mentioned>();
	function declared(type: Type): MissingImport | undefined {
		const seen = new Set<TypeScriptSymbol>();
		const pending = [type.getAliasSymbol(), type.getSymbol()].filter((symbol) => symbol !== undefined);
		for (let symbol = pending.pop(); symbol !== undefined; symbol = pending.pop()) {
			if (seen.has(symbol)) {
				continue;
			}
			seen.add(symbol);
			const named = typesNamedBy(checker, read, symbol);
			const missing = named.find((each) => each.missing !== undefined)?.missing;
			if (missing !== undefined) {
				return missing;
			}
			pending.push(...named.flatMap(({ types }) => types));
		}
		return undefined;
	}
	function behind(operation: string): MissingImport | undefined {
		const [first] = reachedFiles(files, operation, generated).flatMap((file) =>
			(files.get(file)?.unresolved ?? []).map((specifier) => ({ file, specifier })),
		);
		return first;
	}
	return (operation: string, type: Type): string | undefined => {
		const missing = declared(type) ?? ([type, ...type.getAliasTypeArguments()].some(isUnknownOrItsKeys) ? behind(operation) : undefined);
		return missing === undefined ? undefined : unresolved(missing);
	};
}
