import { Effect } from "effect";
import ts from "typescript";
import { packageOf, workspacePackages } from "#imports/workspace.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { parse } from "#rules/parse.ts";
import { findingAt, nodesWhere } from "#rules/stories/syntax.ts";

// The host bounds every RPC handler it serves and MCP bounds every tool, so these two packages own the boundary.
const OWNERS: ReadonlySet<string> = new Set(["@shivaedev/mcp", "@shivaedev/server"]);

const HOST_BOUNDARIES: ReadonlySet<string> = new Set([
	"@shivaedev/server/hostBoundary.ts",
	"@shivaedev/errors/boundary.ts",
	"@shivaedev/errors/rpcBoundary.ts",
	"@shivaedev/errors/rpcBoundaryHandlers.ts",
]);

function specifier(node: ts.Node): ts.StringLiteral | undefined {
	const module = ts.isImportDeclaration(node) || ts.isExportDeclaration(node) ? node.moduleSpecifier : undefined;
	return module !== undefined && ts.isStringLiteral(module) ? module : undefined;
}

function findings(file: SourceFile): readonly Finding[] {
	const source = file.text.includes("oundary") ? parse(file) : undefined;
	if (source === undefined) {
		return [];
	}
	return nodesWhere(source, (node) => HOST_BOUNDARIES.has(specifier(node)?.text ?? "")).map((node) =>
		findingAt(
			source,
			node,
			`Imports ${specifier(node)?.text}, the boundary appHost applies to every handler it serves. Remove the wrapping, build the handlers with rpcHandlers from @shivaedev/server/rpcHandlers.ts and declare the operation's expected failures; the host answers every other failure with ServiceUnavailable when it is retryable and InternalServerError otherwise, in the application's BoundaryWording.`,
		),
	);
}

export const rpcBoundary = defineRule({
	check: (inputs) =>
		Effect.map(workspacePackages(inputs), (packages) =>
			inputs.sources.flatMap((file) => (OWNERS.has(packageOf(packages, file.path)?.name ?? "") ? [] : findings(file))),
		),
	description:
		"The application host bounds every handler it serves, so only @shivaedev/server and @shivaedev/mcp apply the RPC boundary; other modules declare their expected failures instead of importing it. Test-support kits serve handlers through the host as applications do. No config exceptions or inline suppressions; baseline existing debt.",
	id: "effect/rpc-boundary",
	registrable: false,
});
