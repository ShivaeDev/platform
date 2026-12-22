import { isCallExpression, type Node, type SourceFile as Tree } from "@typescript/native/ast";
import { importBindings } from "#rules/stories/importBindings.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

const FILE_SYSTEM = /^node:fs(?:\/promises)?$/u;
const WRITES = /^(?:appendFile|copyFile|mkdir|mkdtemp|symlink|writeFile)(?:Sync)?$/u;

export function fixtureWrites(tree: Tree): readonly Node[] {
	const bindings = importBindings(tree);
	return nodesWhere(tree, isCallExpression).filter(({ expression }) => {
		const [name = "", member = name] = expression.getText().split(".");
		return FILE_SYSTEM.test(bindings.get(name)?.module ?? "") && WRITES.test(member);
	});
}
