import { isCallExpression, isIdentifier, type Node, type SourceFile as Tree } from "@typescript/native/ast";
import { rootName } from "#rules/stories/rootName.ts";
import { importBindings } from "#ts7/rules/stories/importBindings.ts";
import { memberName, nodesWhere } from "#ts7/rules/stories/syntax.ts";

const FILE_SYSTEM = /^(?:node:)?fs(?:\/promises)?$/u;
const WRITES = /^(?:appendFile|copyFile|cp|mkdir|mkdtemp|symlink|writeFile)(?:Sync)?$/u;

export function fixtureWrites(tree: Tree): readonly Node[] {
	const bindings = importBindings(tree);
	if (![...bindings.values()].some(({ module }) => FILE_SYSTEM.test(module))) {
		return [];
	}
	return nodesWhere(tree, (node) => {
		const binding = isCallExpression(node) ? bindings.get(rootName(node.expression)?.text ?? "") : undefined;
		return (
			isCallExpression(node)
			&& binding !== undefined
			&& FILE_SYSTEM.test(binding.module)
			&& WRITES.test((isIdentifier(node.expression) ? binding.imported : memberName(node.expression)) ?? "")
		);
	});
}
