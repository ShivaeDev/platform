import { isCallExpression, isIdentifier, type Node, type SourceFile as Tree } from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { namedImports } from "#imports/namedImports.ts";
import type { SourceFile } from "#rule.ts";

const DEFINE_MODULE = "@shivaedev/contract/defineModule.ts";

function callsDefineModule(tree: Tree): boolean {
	const names = new Set(
		namedImports(tree).flatMap(({ local, module, name }) => (module === DEFINE_MODULE && name === "defineModule" ? [local] : [])),
	);
	function visit(node: Node): boolean {
		return (isCallExpression(node) && isIdentifier(node.expression) && names.has(node.expression.text)) || (node.forEachChild(visit) ?? false);
	}
	return names.size > 0 && visit(tree);
}

export const definedModules = Effect.fn("Imports.definedModules")(function* (sources: readonly SourceFile[]) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(sources.filter(({ text }) => text.includes("defineModule")));
	return new Set([...trees].flatMap(([{ path }, tree]) => (callsDefineModule(tree) ? [path] : [])));
});
