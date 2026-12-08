import { matchesGlob } from "node:path";
import { Effect, Schema } from "effect";
import ts from "typescript";
import { GlobDeclarations, globPatterns, validateGlobs } from "#config/globs.ts";
import { defineRule, type Finding, type RuleContext, type SourceFile, type TypeScriptProgram } from "#rule.ts";
import { rootedFindings } from "#rules/rootedFindings.ts";
import { matchesAny } from "#rules/stories/matchesAny.ts";
import { findingAt, nodesWhere } from "#rules/stories/syntax.ts";

const MESSAGE =
	"Builds MCP tool handlers with the toolkit's native toLayer, which skips the RPC error boundary: Effect's McpServer then answers an undeclared failure with its own fixed text, and nothing redacts it or applies the application's wording. Use toolHandlers(toolkit, handlers) from @shivaedev/mcp/toolHandlers.ts.";
const TOOLKIT = /\/effect\/(?:src|dist(?:\/dts)?)\/(?:unstable\/)?ai\/Toolkit\.(?:d\.)?ts$/u;

const ToolHandlersOptions = Schema.Struct({
	owners: GlobDeclarations,
});

type Options = typeof ToolHandlersOptions.Type;

// The receiver's type decides, because a toolkit often arrives from a function or another module rather than a visible Toolkit.make.
function nativeToolkitLayer(checker: ts.TypeChecker, node: ts.Node): boolean {
	if (!(ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === "toLayer")) {
		return false;
	}
	const declarations = checker.getSymbolAtLocation(node.expression.name)?.declarations ?? [];
	return declarations.some((declaration) => TOOLKIT.test(declaration.getSourceFile().fileName.replaceAll("\\", "/")));
}

function findingsIn(files: readonly SourceFile[], { checker, sourceFile }: TypeScriptProgram): readonly Finding[] {
	return files.flatMap((file) => {
		const source = sourceFile(file.path);
		return source === undefined
			? []
			: nodesWhere(source, (node) => nativeToolkitLayer(checker, node)).map((node) => ({ ...findingAt(source, node, MESSAGE), file: file.path }));
	});
}

const toolHandlerFindings = Effect.fn("Effect.toolHandlerFindings")(function* (inputs: RuleContext<Options>) {
	const owners = globPatterns(inputs.options.owners);
	return yield* rootedFindings(inputs, {
		checks: (file) => file.text.includes("toLayer") && !matchesAny(file.path, owners),
		findings: findingsIn,
	});
});

export const toolHandlers = defineRule({
	check: toolHandlerFindings,
	description: "MCP tool handlers are built with toolHandlers from @shivaedev/mcp, so every tool answers behind the same error boundary as RPC.",
	id: "effect/tool-handlers",
	needs: "type-checker",
	options: Schema.toStandardSchemaV1(ToolHandlersOptions, { parseOptions: { errors: "all", onExcessProperty: "error" } }),
	validate: (context) => validateGlobs(context, matchesGlob),
});
