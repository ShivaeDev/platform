import { Effect } from "effect";
import { isCallExpression, isIdentifier, isNewExpression, isVariableDeclaration, isVariableStatement, type Node, NodeFlags } from "typescript/ast";
import { lineOf } from "#compiler/nodes.ts";
import { defineRule, type Finding } from "#rule.ts";
import { applicationSources } from "#rules/stories/applicationSources.ts";
import { calledName } from "#rules/stories/calledName.ts";
import { clockReads } from "#rules/stories/clockReads.ts";
import { importBindings } from "#rules/stories/importBindings.ts";
import { type Declared, reachedCode } from "#rules/stories/reachedCode.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

const REPAIR =
	"An open page keeps this answer when its time is over, because the clock tells nobody. Ask isAhead(moment) from @shivaedev/changes/isAhead.ts for each row, as in Effect.filter(rows, ({ expiresAt }) => isAhead(expiresAt)), or AccountClock.today for the person's day, and the query runs again at that moment. A function that calls isAhead itself, and not through a helper, may also read the clock, to keep old rows out of its SQL. Count a window back from the clock itself, as in DateTime.subtract(yield* DateTime.now, { days: 7 }).";

function isQuery({ node, tree }: Declared): boolean {
	const call = isVariableDeclaration(node) ? node.initializer : undefined;
	const callee = call !== undefined && isCallExpression(call) ? call.expression : undefined;
	const binding = callee !== undefined && isIdentifier(callee) ? importBindings(tree).get(callee.text) : undefined;
	return binding?.imported === "query" && binding.module === "@shivaedev/contract/operation.ts";
}

function asksAhead(code: Node): boolean {
	return nodesWhere(code, isIdentifier).some(({ text }) => text === "isAhead");
}

// A cache of the process compares with the clock to refresh itself, and a page cannot wait for that.
function keepsCache({ node, tree }: Declared): boolean {
	const kept = tree.statements.filter(isVariableStatement).flatMap(({ declarationList: { declarations, flags } }) =>
		declarations.filter(({ initializer }) => {
			const filled = initializer !== undefined && isNewExpression(initializer) && calledName(initializer) === "Map";
			return (flags & NodeFlags.Let) !== 0 || (filled && initializer.arguments?.length === 0);
		}),
	);
	const names = new Set(kept.map(({ name }) => name.getText(tree)));
	return nodesWhere(node, isIdentifier).some(({ text }) => names.has(text));
}

export const clockInQueries = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		const sources = yield* applicationSources(inputs, ({ path }) => /\.tsx?$/u.test(path));
		if (!sources.some(({ text }) => text.includes("@shivaedev/contract/operation.ts"))) {
			return [];
		}
		const code = yield* reachedCode(inputs, sources);
		const found = new Map<Node, Finding>();
		for (const query of code.declared.filter(isQuery)) {
			for (const reached of code.from(query)) {
				const { file, node, tree } = reached;
				for (const read of asksAhead(node) || keepsCache(reached) ? [] : clockReads(node)) {
					found.set(read, found.get(read) ?? { file, line: lineOf(tree, read), message: `Reads the clock for the query ${query.name}. ${REPAIR}` });
				}
			}
		}
		return [...found.values()];
	}),
	description:
		"A query of an application, and the code it calls, asks isAhead or AccountClock instead of the clock, so that an open page follows the time. A window that reaches back from now and a moment that is only written down are left alone.",
	id: "boundaries/clock-in-queries",
});
