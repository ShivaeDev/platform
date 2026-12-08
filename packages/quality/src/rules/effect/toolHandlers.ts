import { matchesGlob } from "node:path";
import { Effect, Schema } from "effect";
import ts from "typescript";
import { GlobDeclarations, globPatterns, validateGlobs } from "#config/globs.ts";
import { defineRule, type Finding, type RuleContext, type SourceFile, type TypeScriptProgram } from "#rule.ts";
import { rootedFindings } from "#rules/rootedFindings.ts";
import { matchesAny } from "#rules/stories/matchesAny.ts";
import { findingAt, nodesWhere } from "#rules/stories/syntax.ts";

const MESSAGE =
	"Builds the handlers of a toolkit served with McpServer.toolkit through its native toLayer, which skips the RPC error boundary: Effect's McpServer then answers an undeclared failure with its own fixed text, and nothing redacts it or applies the application's wording. Use toolHandlers(toolkit, handlers) from @shivaedev/mcp/toolHandlers.ts.";
const TOOLKIT = /\/effect\/(?:src|dist(?:\/dts)?)\/(?:unstable\/)?ai\/Toolkit\.(?:d\.)?ts$/u;
const MCP_SERVER = /\/effect\/(?:src|dist(?:\/dts)?)\/(?:unstable\/)?ai\/McpServer\.(?:d\.)?ts$/u;

const ToolHandlersOptions = Schema.Struct({
	owners: GlobDeclarations,
});

type Options = typeof ToolHandlersOptions.Type;

function declaredIn(checker: ts.TypeChecker, name: ts.Node, path: RegExp): boolean {
	return (checker.getSymbolAtLocation(name)?.declarations ?? []).some((declaration) =>
		path.test(declaration.getSourceFile().fileName.replaceAll("\\", "/")),
	);
}

// A toolkit is named by the binding it is read from, or by the function returning it, so the same name links its toLayer to its McpServer.toolkit.
function toolkitSymbol(checker: ts.TypeChecker, expression: ts.Expression): ts.Symbol | undefined {
	const value = ts.isParenthesizedExpression(expression) ? expression.expression : expression;
	const named = ts.isCallExpression(value) ? value.expression : value;
	const name = ts.isPropertyAccessExpression(named) ? named.name : named;
	const symbol = ts.isIdentifier(name) ? checker.getSymbolAtLocation(name) : undefined;
	return symbol !== undefined && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

function methodCall(node: ts.Node, method: string): node is ts.CallExpression & { readonly expression: ts.PropertyAccessExpression } {
	return ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === method;
}

// Only a toolkit that McpServer serves answers an MCP client; a toolkit handed to LanguageModel answers the model, which needs the failure itself.
function servedToolkits(sources: readonly ts.SourceFile[], checker: ts.TypeChecker): ReadonlySet<ts.Symbol> {
	return new Set(
		sources.flatMap((source) =>
			nodesWhere(source, (node) => methodCall(node, "toolkit") && declaredIn(checker, node.expression.name, MCP_SERVER)).flatMap((node) => {
				const argument = ts.isCallExpression(node) ? node.arguments[0] : undefined;
				const symbol = argument === undefined ? undefined : toolkitSymbol(checker, argument);
				return symbol === undefined ? [] : [symbol];
			}),
		),
	);
}

function findingsIn(files: readonly SourceFile[], { checker, sourceFile }: TypeScriptProgram, owners: readonly string[]): readonly Finding[] {
	const sources = files.flatMap((file) => {
		const source = sourceFile(file.path);
		return source === undefined ? [] : [[file, source] as const];
	});
	const served = servedToolkits(
		sources.map(([, source]) => source),
		checker,
	);
	return sources
		.filter(([file]) => !matchesAny(file.path, owners))
		.flatMap(([file, source]) =>
			nodesWhere(source, (node) => {
				if (!(methodCall(node, "toLayer") && declaredIn(checker, node.expression.name, TOOLKIT))) {
					return false;
				}
				const symbol = toolkitSymbol(checker, node.expression.expression);
				return symbol !== undefined && served.has(symbol);
			}).map((node) => ({ ...findingAt(source, node, MESSAGE), file: file.path })),
		);
}

const toolHandlerFindings = Effect.fn("Effect.toolHandlerFindings")(function* (inputs: RuleContext<Options>) {
	const owners = globPatterns(inputs.options.owners);
	return yield* rootedFindings(inputs, {
		checks: (file) => file.text.includes("toLayer") || file.text.includes("McpServer"),
		findings: (files, typeScript) => findingsIn(files, typeScript, owners),
	});
});

export const toolHandlers = defineRule({
	check: toolHandlerFindings,
	description:
		"The handlers of a toolkit served with McpServer.toolkit are built with toolHandlers from @shivaedev/mcp, so every tool answers behind the same error boundary as RPC.",
	id: "effect/tool-handlers",
	needs: "type-checker",
	options: Schema.toStandardSchemaV1(ToolHandlersOptions, { parseOptions: { errors: "all", onExcessProperty: "error" } }),
	validate: (context) => validateGlobs(context, matchesGlob),
});
