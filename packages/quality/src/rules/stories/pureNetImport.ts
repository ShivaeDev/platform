import { isImportDeclaration, isNamedImports, type SourceFile as Tree } from "@typescript/native/ast";
import type { ImportEdge } from "#imports/graph.ts";
import { lineOf } from "#imports/sites.ts";

const PURE = new Set(["BlockList", "isIP"]);

export function pureNetImport({ line, specifier }: ImportEdge, tree: Tree | undefined): boolean {
	const statement =
		specifier === "node:net"
			? tree?.statements.filter(isImportDeclaration).find((node) => lineOf(node.getSourceFile(), node.moduleSpecifier) === line)
			: undefined;
	const { name, namedBindings } = statement?.importClause ?? {};
	return (
		name === undefined
		&& namedBindings !== undefined
		&& isNamedImports(namedBindings)
		&& namedBindings.elements.every((element) => element.isTypeOnly || PURE.has((element.propertyName ?? element.name).text))
	);
}
