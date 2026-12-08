import ts from "typescript";
import { isTestSupport } from "#naming/testName.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { parse } from "#rules/parse.ts";
import { findingAt, nodesWhere } from "#rules/stories/syntax.ts";

const HOST_BOUNDARIES: ReadonlySet<string> = new Set([
	"@shivaedev/server/rpcBoundary.ts",
	"@shivaedev/server/hostBoundary.ts",
	"@shivaedev/errors/boundary.ts",
	"@shivaedev/errors/rpcBoundaryHandlers.ts",
]);

function specifier(node: ts.Node): ts.StringLiteral | undefined {
	const module = ts.isImportDeclaration(node) || ts.isExportDeclaration(node) ? node.moduleSpecifier : undefined;
	return module !== undefined && ts.isStringLiteral(module) ? module : undefined;
}

function findings(file: SourceFile): readonly Finding[] {
	const source = isTestSupport(file.path) || !file.text.includes("oundary") ? undefined : parse(file);
	if (source === undefined) {
		return [];
	}
	return nodesWhere(source, (node) => HOST_BOUNDARIES.has(specifier(node)?.text ?? "")).map((node) =>
		findingAt(
			source,
			node,
			`Imports ${specifier(node)?.text}, the boundary appHost applies to every handler it serves. Remove the wrapping and declare the operation's expected failures; the host answers every other failure with InternalServerError in the application's BoundaryWording.`,
		),
	);
}

export const rpcBoundary = defineRule({
	check: ({ sources }) => sources.flatMap(findings),
	description:
		"The application host bounds every handler it serves, so only @shivaedev/server applies the RPC boundary; other modules declare their expected failures instead of importing it. Test-support kits are accepted. No config exceptions or inline suppressions; baseline existing debt.",
	id: "effect/rpc-boundary",
	registrable: false,
});
