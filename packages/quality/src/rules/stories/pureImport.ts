import { isImportDeclaration, isNamedImports, type SourceFile as Tree } from "@typescript/native/ast";
import type { ImportEdge } from "#imports/graph.ts";
import { lineOf } from "#imports/sites.ts";
import { HTTP_ENGINES } from "#rules/stories/engineOf.ts";

const PURE_NET = new Set(["BlockList", "isIP"]);

const PURE: ReadonlyMap<string, (name: string) => boolean> = new Map([
	["effect/http", (name) => !HTTP_ENGINES.has(name)],
	["node:net", (name) => PURE_NET.has(name)],
]);

export function pureImport({ line, specifier }: ImportEdge, tree: Tree | undefined): boolean {
	const pure = PURE.get(specifier);
	const statement =
		pure === undefined
			? undefined
			: tree?.statements.filter(isImportDeclaration).find((node) => lineOf(node.getSourceFile(), node.moduleSpecifier) === line);
	const { name, namedBindings } = statement?.importClause ?? {};
	return (
		pure !== undefined
		&& name === undefined
		&& namedBindings !== undefined
		&& isNamedImports(namedBindings)
		&& namedBindings.elements.every((element) => element.isTypeOnly || pure((element.propertyName ?? element.name).text))
	);
}
