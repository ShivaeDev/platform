import {
	type CallExpression,
	type Expression,
	isArrowFunction,
	isAsExpression,
	isAwaitExpression,
	isBinaryExpression,
	isCallExpression,
	isFunctionExpression,
	isIdentifier,
	isNewExpression,
	isNonNullExpression,
	isObjectLiteralExpression,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isSatisfiesExpression,
	isStringLiteralLikeNode,
	isTemplateExpression,
	isVariableDeclaration,
	type NewExpression,
	type Node,
	SyntaxKind,
	type SourceFile as Tree,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { lineOf } from "#imports/sites.ts";
import { isTestSupport } from "#naming/testName.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { type ImportBinding, importBindings } from "#ts7/rules/stories/importBindings.ts";
import { memberName, nodesWhere, unwrapped } from "#ts7/rules/stories/syntax.ts";

const SERVER_MODULES = new Set(["http", "https", "net"]);
const CONSTRUCTORS: ReadonlyMap<string, SyntaxKind> = new Map([
	["createServer", SyntaxKind.CallExpression],
	["Server", SyntaxKind.NewExpression],
]);
const HELPERS =
	"loopbackServer from @shivaedev/test-story/server/adapters/loopback.ts, which listens on a loopback port and closes it with the story's scope, or fake an outside HTTP API with fakeHttpService from @shivaedev/test-story/server/fakeHttpService.ts.";
const REPAIR = `Hand the server to ${HELPERS}`;
const NET_REPAIR = `For a free port or a listening endpoint, hand a node:http server to ${HELPERS}`;

function serverModule(binding: ImportBinding | undefined): string | undefined {
	const name = binding?.module.replace(/^node:/u, "");
	return name !== undefined && SERVER_MODULES.has(name) ? `node:${name}` : undefined;
}

type Construction = CallExpression | NewExpression;

function isConstruction(node: Node): node is Construction {
	return isCallExpression(node) || isNewExpression(node);
}

function constructedFrom(node: Construction, bindings: ReadonlyMap<string, ImportBinding>): string | undefined {
	const callee = unwrapped(node.expression);
	if (isIdentifier(callee)) {
		const binding = bindings.get(callee.text);
		return binding !== undefined && CONSTRUCTORS.get(binding.imported) === node.kind ? serverModule(binding) : undefined;
	}
	const receiver = isPropertyAccessExpression(callee) ? unwrapped(callee.expression) : undefined;
	const binding = receiver !== undefined && isIdentifier(receiver) ? bindings.get(receiver.text) : undefined;
	return CONSTRUCTORS.get(memberName(callee) ?? "") === node.kind ? serverModule(binding) : undefined;
}

function outermost(node: Node): Node {
	const parent = node.parent;
	const wraps =
		isParenthesizedExpression(parent)
		|| isAsExpression(parent)
		|| isSatisfiesExpression(parent)
		|| isNonNullExpression(parent)
		|| isAwaitExpression(parent);
	return wraps ? outermost(parent) : node;
}

function boundName(node: Node): string | undefined {
	const parent = node.parent;
	if (isVariableDeclaration(parent) && parent.initializer === node && isIdentifier(parent.name)) {
		return parent.name.text;
	}
	const assigned = isBinaryExpression(parent) && parent.operatorToken.kind === SyntaxKind.EqualsToken && parent.right === node;
	return assigned && isIdentifier(parent.left) ? parent.left.text : undefined;
}

// A node:net server that handles its own sockets speaks a protocol other than HTTP, which neither shared helper serves.
function handlesSockets(created: Construction): boolean {
	return (created.arguments ?? []).map(unwrapped).some((value) => isArrowFunction(value) || isFunctionExpression(value) || isIdentifier(value));
}

function socketPath(argument: Expression | undefined): boolean {
	const value = argument === undefined ? undefined : unwrapped(argument);
	if (value === undefined || !isObjectLiteralExpression(value)) {
		return value !== undefined && (isStringLiteralLikeNode(value) || isTemplateExpression(value));
	}
	return value.properties.some(
		(property) => "name" in property && property.name !== undefined && isIdentifier(property.name) && property.name.text === "path",
	);
}

// loopbackServer serves a loopback TCP port, so a server listening on a Unix socket or pipe path has no shared replacement.
function portListeners(source: Tree): readonly Node[] {
	return nodesWhere(source, (node) => isCallExpression(node) && memberName(node.expression) === "listen" && !socketPath(node.arguments[0])).flatMap(
		(call) => {
			const callee = isCallExpression(call) ? unwrapped(call.expression) : undefined;
			return callee !== undefined && isPropertyAccessExpression(callee) ? [unwrapped(callee.expression)] : [];
		},
	);
}

function findings(file: SourceFile, source: Tree): readonly Finding[] {
	const bindings = importBindings(source);
	const listeners = portListeners(source);
	const names = new Set(listeners.flatMap((listener) => (isIdentifier(listener) ? [listener.text] : [])));
	return nodesWhere(source, isConstruction).flatMap((created) => {
		const module = constructedFrom(created, bindings);
		const name = boundName(outermost(created));
		const listened = listeners.includes(created) || (name !== undefined && names.has(name));
		if (module === undefined || !listened || (module === "node:net" && handlesSockets(created))) {
			return [];
		}
		return [
			{
				file: file.path,
				line: lineOf(source, created),
				message: `Starts a ${module} server with listen in test-support. ${module === "node:net" ? NET_REPAIR : REPAIR}`,
			},
		];
	});
}

export const rawServers = defineRule({
	check: Effect.fn("Stories.check")(function* ({ sources }) {
		const compiler = yield* Compiler;
		const trees = yield* compiler.sourceTrees(sources.filter((file) => isTestSupport(file.path) && file.text.includes("listen")));
		return [...trees].flatMap(([file, tree]) => findings(file, tree));
	}),
	description:
		"Test-support listens on no loopback port with a node:http, node:https or node:net server of its own: hand a Node HTTP server to test-story's loopbackServer, or fake an outside HTTP API with fakeHttpService. Unix socket listeners and node:net servers that handle their own sockets are accepted.",
	id: "tests/raw-servers",
});
