import type { Type } from "@typescript/native/sync";
import { declaredAt } from "#compiler/nodes.ts";

const BROWSER = /(?:^|\/)lib\.(?:dom|webworker)(?:\.[\w-]+)?\.d\.ts$|\/node_modules\/(?:@types\/)?react(?:-dom)?\//iu;

export function browserLibraryType(type: Type): boolean {
	return declaredAt(type.getSymbol(), BROWSER) || declaredAt(type.getAliasSymbol(), BROWSER);
}
