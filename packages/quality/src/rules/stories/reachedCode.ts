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
import { declaredIn, definesService, memberCode, membersNamed, spreadInto } from "#rules/stories/serviceMembers.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

export interface Declared {
	readonly file: string;
	readonly node: Node;
	readonly tree: SourceFile;
}

interface Reached extends Declared {
	readonly beside?: ReadonlyMap<string, Node> | undefined;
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
	function namedIn({ file, node }: Declared): readonly Declared[] {
		return nodesWhere(node, isIdentifier).flatMap(({ text }) => find(file, text) ?? []);
	}
	// A service is reached through the members that somebody calls, because a query that reads says nothing about the commands beside it.
	function inService(service: Declared, names: ReadonlySet<string>): readonly Reached[] {
		const parts = new Map([service, ...namedIn(service)].map((part) => [part.node, part]));
		const members: Reached[] = [];
		for (const { file, node, tree } of parts.values()) {
			if (node !== service.node && definesService(node)) {
				continue;
			}
			const beside = declaredIn(node);
			members.push(...memberCode(node, names).map((member) => ({ beside, file, node: member, tree })));
			for (const spread of spreadInto(node)) {
				for (const part of namedIn({ file, node: spread, tree })) {
					parts.set(part.node, part);
				}
			}
		}
		return members;
	}
	function next({ beside, file, node, tree }: Reached): readonly Reached[] {
		const members = membersNamed(node);
		return nodesWhere(node, isIdentifier).flatMap(({ text }): readonly Reached[] => {
			const local = beside?.get(text);
			if (local !== undefined) {
				return [{ beside, file, node: local, tree }];
			}
			const found = find(file, text);
			if (found === undefined) {
				return [];
			}
			return definesService(found.node) ? inService(found, members) : [found];
		});
	}
	return {
		declared: [...modules].flatMap(([file, { declared, tree }]) => [...declared].map(([name, node]) => ({ file, name, node, tree }))),
		from: (start: Declared): readonly Declared[] => {
			const reached = new Map<Node, Reached>([[start.node, start]]);
			for (const each of reached.values()) {
				for (const found of next(each)) {
					if (!reached.has(found.node)) {
						reached.set(found.node, found);
					}
				}
			}
			return [...reached.values()];
		},
	};
});
