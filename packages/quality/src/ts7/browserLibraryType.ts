import type { Type } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";

export function browserLibraryType(type: Type): boolean {
	return [type.getSymbol(), type.getAliasSymbol()].some((symbol) =>
		declarationsOf(symbol).some((declaration) => {
			const source = declaration.getSourceFile();
			const path = source.fileName.replaceAll("\\", "/");
			return /(?:^|\/)lib\.(?:dom|webworker)(?:\.[\w-]+)?\.d\.ts$/u.test(path) || /\/node_modules\/(?:@types\/)?react(?:-dom)?\//u.test(path);
		}),
	);
}
