import { basename } from "node:path";
import { isIdentifier, isPropertyAccessExpression, type SourceFile as Tree } from "typescript/ast";
import { lineOf } from "#imports/sites.ts";
import { importBindings, NAMESPACE } from "#rules/stories/importBindings.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

export interface LibraryUse {
	readonly line: number;
	// Such as `Effect.runSync`, by the names that Effect and Vitest give it.
	readonly what: string;
}

const LIBRARIES = /^(?:effect|vitest|@effect\/vitest)(?:\/|$)/u;

function usesIn(tree: Tree): readonly LibraryUse[] {
	const bindings = importBindings(tree);
	return nodesWhere(tree, isPropertyAccessExpression).flatMap((node) => {
		const from = isIdentifier(node.expression) ? bindings.get(node.expression.text) : undefined;
		if (from === undefined || !LIBRARIES.test(from.module)) {
			return [];
		}
		const receiver = from.imported === NAMESPACE ? basename(from.module) : from.imported;
		return [{ line: lineOf(tree, node), what: `${receiver}.${node.name.text}` }];
	});
}

const known = new WeakMap<Tree, readonly LibraryUse[]>();

// The members of Effect and Vitest that a module reads. Many unit tests reach the same modules, so each is read once.
export function libraryUses(tree: Tree): readonly LibraryUse[] {
	const uses = known.get(tree) ?? usesIn(tree);
	known.set(tree, uses);
	return uses;
}
