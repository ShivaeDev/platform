import { Effect } from "effect";
import {
	isClassDeclaration,
	isFunctionDeclaration,
	isIdentifier,
	isVariableStatement,
	type Node,
	type SourceFile,
	type Statement,
} from "typescript/ast";
import { Compiler } from "#compiler/service.ts";
import { importGraph } from "#imports/graph.ts";
import type { RuleInputs, SourceFile as Source } from "#rule.ts";
import { importBindings } from "#rules/stories/importBindings.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

export interface Declared {
	readonly file: string;
	readonly node: Node;
	readonly tree: SourceFile;
}

function named(statement: Statement): ReadonlyArray<readonly [string, Node]> {
	if (isVariableStatement(statement)) {
		return statement.declarationList.declarations.flatMap((each) => (isIdentifier(each.name) ? [[each.name.text, each] as const] : []));
	}
	const name = isFunctionDeclaration(statement) || isClassDeclaration(statement) ? statement.name : undefined;
	return name === undefined ? [] : [[name.text, statement]];
}

// The code at the top of a module that a piece of code names, and what that code names in turn, in the modules of the repository.
export const reachedCode = Effect.fn("Syntax.reachedCode")(function* (inputs: RuleInputs, sources: readonly Source[]) {
	const trees = yield* (yield* Compiler).sourceTrees(sources);
	const modules = new Map([...trees].map(([{ path }, tree]) => [path, { declared: new Map(tree.statements.flatMap(named)), tree }]));
	const targets = new Map(
		(yield* importGraph(inputs)).edges.flatMap(({ from, specifier, to }) =>
			to.kind === "file" ? [[`${from}\n${specifier}`, to.path] as const] : [],
		),
	);
	function find(file: string, name: string): Declared | undefined {
		const module = modules.get(file);
		const node = module?.declared.get(name);
		if (module === undefined || node !== undefined) {
			return module === undefined || node === undefined ? undefined : { file, node, tree: module.tree };
		}
		const binding = importBindings(module.tree).get(name);
		const target = binding === undefined ? undefined : targets.get(`${file}\n${binding.module}`);
		return binding === undefined || target === undefined ? undefined : find(target, binding.imported);
	}
	return {
		declared: [...modules].flatMap(([file, { declared, tree }]) => [...declared].map(([name, node]) => ({ file, name, node, tree }))),
		from: (start: Declared): readonly Declared[] => {
			const reached = new Map<Node, Declared>([[start.node, start]]);
			for (const { file, node } of reached.values()) {
				for (const { text } of nodesWhere(node, isIdentifier)) {
					const next = find(file, text);
					if (next !== undefined && !reached.has(next.node)) {
						reached.set(next.node, next);
					}
				}
			}
			return [...reached.values()];
		},
	};
});
