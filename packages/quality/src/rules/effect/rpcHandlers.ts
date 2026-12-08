import { Effect } from "effect";
import ts from "typescript";
import { defineRule, type Finding, type RuleInputs, type SourceFile, type TypeScriptProgram } from "#rule.ts";
import { rootedFindings } from "#rules/rootedFindings.ts";
import { findingAt, nodesWhere } from "#rules/stories/syntax.ts";

const MESSAGE =
	"Builds the handlers of a group the application host serves through its native toLayer, which admits only the declared failures, so an undeclared one such as a SqlError for a lost connection gets ended with Effect.orDie or mapped by hand instead of reaching the host's boundary, which answers it with ServiceUnavailable or InternalServerError. Use rpcHandlers(group, handlers) from @shivaedev/server/rpcHandlers.ts, and return a plain object instead of group.of(...).";
const RPC_GROUP = /\/effect\/(?:src|dist(?:\/dts)?)\/(?:unstable\/)?rpc\/RpcGroup\.(?:d\.)?ts$/u;
const SERVER = /(?:\/packages\/server\/src\/|\/@shivaedev\/server\/(?:src|dist)\/)/u;
const COMBINATORS: ReadonlySet<string> = new Set(["merge", "middleware", "omit", "prefix", "annotate", "annotateMerge"]);

function aliased(checker: ts.TypeChecker, symbol: ts.Symbol | undefined): ts.Symbol | undefined {
	return symbol !== undefined && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

// A group is named by the binding it is read from, so `Notes`, `Notes.application` and `Notes.merge(Other)` all name Notes, and a group returned from a function is named by that function.
function groupSymbols(checker: ts.TypeChecker, expression: ts.Expression): readonly ts.Symbol[] {
	if (ts.isParenthesizedExpression(expression)) {
		return groupSymbols(checker, expression.expression);
	}
	if (ts.isPropertyAccessExpression(expression)) {
		return groupSymbols(checker, expression.expression);
	}
	if (ts.isCallExpression(expression)) {
		const callee = expression.expression;
		return ts.isPropertyAccessExpression(callee) && COMBINATORS.has(callee.name.text)
			? [...groupSymbols(checker, callee.expression), ...expression.arguments.flatMap((argument) => groupSymbols(checker, argument))]
			: groupSymbols(checker, callee);
	}
	const symbol = ts.isIdentifier(expression) ? aliased(checker, checker.getSymbolAtLocation(expression)) : undefined;
	return symbol === undefined ? [] : [symbol];
}

function property(literal: ts.ObjectLiteralExpression, name: string): ts.Expression | undefined {
	const found = literal.properties.find((member) => member.name !== undefined && ts.isIdentifier(member.name) && member.name.text === name);
	if (found !== undefined && ts.isShorthandPropertyAssignment(found)) {
		return found.name;
	}
	return found !== undefined && ts.isPropertyAssignment(found) ? found.initializer : undefined;
}

function declaredByServer(type: ts.Type): boolean {
	const symbols = [
		type.aliasSymbol,
		type.getSymbol(),
		...(type.isUnionOrIntersection() ? type.types.flatMap((member) => [member.aliasSymbol, member.getSymbol()]) : []),
	];
	return symbols.some((symbol) =>
		(symbol?.declarations ?? []).some((declaration) => SERVER.test(declaration.getSourceFile().fileName.replaceAll("\\", "/"))),
	);
}

// appHost, hostRpcRoutes and an AppModule registration all take hand-written handlers as a group beside its handlers, in an object the server's own types describe.
function servedGroups(sources: readonly ts.SourceFile[], checker: ts.TypeChecker): ReadonlySet<ts.Symbol> {
	return new Set(
		sources.flatMap((source) =>
			nodesWhere(source, (node) => {
				if (!(ts.isObjectLiteralExpression(node) && property(node, "handlers") !== undefined)) {
					return false;
				}
				const contextual = checker.getContextualType(node);
				return contextual !== undefined && declaredByServer(contextual);
			}).flatMap((node) => {
				const group = ts.isObjectLiteralExpression(node) ? property(node, "group") : undefined;
				return group === undefined ? [] : groupSymbols(checker, group);
			}),
		),
	);
}

function nativeToLayer(checker: ts.TypeChecker, node: ts.Node): node is ts.CallExpression & { readonly expression: ts.PropertyAccessExpression } {
	return (
		ts.isCallExpression(node)
		&& ts.isPropertyAccessExpression(node.expression)
		&& node.expression.name.text === "toLayer"
		&& (checker.getSymbolAtLocation(node.expression.name)?.declarations ?? []).some((declaration) =>
			RPC_GROUP.test(declaration.getSourceFile().fileName.replaceAll("\\", "/")),
		)
	);
}

function findingsIn(files: readonly SourceFile[], { checker, sourceFile }: TypeScriptProgram): readonly Finding[] {
	const sources = files.flatMap((file) => {
		const source = sourceFile(file.path);
		return source === undefined ? [] : [[file, source] as const];
	});
	const served = servedGroups(
		sources.map(([, source]) => source),
		checker,
	);
	return sources.flatMap(([file, source]) =>
		nodesWhere(
			source,
			(node) => nativeToLayer(checker, node) && groupSymbols(checker, node.expression.expression).some((symbol) => served.has(symbol)),
		).map((node) => ({ ...findingAt(source, node, MESSAGE), file: file.path })),
	);
}

const rpcHandlerFindings = Effect.fn("Effect.rpcHandlerFindings")(function* (inputs: RuleInputs) {
	return yield* rootedFindings(inputs, {
		checks: (file) => file.text.includes("toLayer") || file.text.includes("handlers"),
		findings: findingsIn,
	});
});

export const rpcHandlers = defineRule({
	check: rpcHandlerFindings,
	description:
		"The handlers of a group the application host serves, named as a group beside its handlers, are built with rpcHandlers from @shivaedev/server, so an undeclared failure reaches the host's boundary instead of being ended or mapped by hand. A native RpcServer or a client fake that serves a group without the host keeps toLayer.",
	id: "effect/rpc-handlers",
	needs: "type-checker",
});
