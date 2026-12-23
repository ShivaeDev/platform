import {
	type CallExpression,
	isArrowFunction,
	isCallExpression,
	isIdentifier,
	isPropertyAccessExpression,
	isVariableDeclaration,
	type SourceFile as Tree,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { lineOf } from "#imports/sites.ts";
import { isTestSupport } from "#naming/testName.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { type ImportBindings, importBindings, importedValue } from "#rules/stories/importBindings.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

const SERVER_MODULES = new Set(["node:http", "node:net"]);
const HELPERS =
	"loopbackServer from @shivaedev/test-story/server/adapters/loopback.ts, which listens on a loopback port and closes it with the story's scope, or fake an outside HTTP API with fakeHttpService from @shivaedev/test-story/server/fakeHttpService.ts.";
const REPAIR = `Hand the server to ${HELPERS}`;
const NET_REPAIR = `For a listening endpoint, hand a node:http server to ${HELPERS}`;
const PROBE =
	"Closes a loopbackServer to learn a free port, which something else can take before it is used. Listen on port 0 and read the address from the server that listens.";

// loopbackServer serves a loopback TCP port, so a server listening on a Unix socket or pipe path has no shared replacement.
const PORT = /^\.listen\((?!["'`])/u;

function listensOnPort(created: CallExpression, source: Tree): boolean {
	const { parent } = created;
	if (isPropertyAccessExpression(parent)) {
		return PORT.test(source.text.slice(created.end));
	}
	const name = isVariableDeclaration(parent) ? parent.name.getText() : undefined;
	return nodesWhere(source, isIdentifier).some((node) => node.text === name && PORT.test(source.text.slice(node.end)));
}

// A node:net server that handles its own sockets speaks a protocol other than HTTP, which neither shared helper serves.
function handlesSockets(created: CallExpression): boolean {
	return created.arguments.some((value) => isArrowFunction(value) || isIdentifier(value));
}

function probesPort(call: CallExpression, bindings: ImportBindings): boolean {
	return (
		importedValue(call.expression, bindings)?.imported === "loopbackServer"
		&& isCallExpression(call.parent)
		&& call.parent.expression.getText() === "Effect.scoped"
	);
}

function findings(file: SourceFile, source: Tree): readonly Finding[] {
	const bindings = importBindings(source);
	return nodesWhere(source, isCallExpression).flatMap((created) => {
		if (probesPort(created, bindings)) {
			return [{ file: file.path, line: lineOf(source, created), message: PROBE }];
		}
		const { module = "" } = importedValue(created.expression, bindings) ?? {};
		if (!(SERVER_MODULES.has(module) && listensOnPort(created, source)) || (module === "node:net" && handlesSockets(created))) {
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
		const trees = yield* compiler.sourceTrees(sources.filter((file) => isTestSupport(file.path) && /listen|loopbackServer/u.test(file.text)));
		return [...trees].flatMap(([file, tree]) => findings(file, tree));
	}),
	description:
		"Test-support listens on no loopback port with a node:http or node:net server of its own: hand a Node HTTP server to test-story's loopbackServer, or fake an outside HTTP API with fakeHttpService. No loopbackServer is closed only to learn a free port. Unix socket listeners and node:net servers that handle their own sockets are accepted.",
	id: "tests/raw-servers",
});
