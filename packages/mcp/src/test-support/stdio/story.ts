import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { Effect, Fiber, Option, Schema } from "effect";
import { McpProtocol, McpSchema } from "effect/ai";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { callTool, listTools } from "#test/mcpClient.ts";
import { programFiles } from "#test/stdio/programFiles.ts";
import { type Protocol, programCommand, spawnProgram } from "#test/stdio/spawnProgram.ts";

const isProtocolMessage = Schema.decodeUnknownOption(Schema.fromJsonString(McpSchema.JsonRpcMessage));

const startEngine = Effect.fnUntraced(function* (protocol: Protocol) {
	const directory = yield* Effect.acquireRelease(
		Effect.promise(() => mkdtemp(join(tmpdir(), "mcp-stdio-"))),
		(temporary) => Effect.promise(() => rm(temporary, { force: true, recursive: true })),
	);
	const files = programFiles(directory);
	yield* Effect.promise(() => Promise.all([writeFile(files.shared, "file contents"), writeFile(files.reports, "")]));
	const holding: { call: Fiber.Fiber<unknown, unknown> | undefined } = { call: undefined };
	return { ...(yield* spawnProgram(protocol, directory)), files, holding };
});

function stdioKit(protocol: Protocol) {
	return storyKit({
		create: () => startEngine(protocol),
		inspect: ({ stdout }) => ({ stdout: stdout() }),
		layer: NodeServices.layer,
		name: "a program that serves tools over stdio",
		stages: [],
		verbs: ({ client, close, exitCode, files, holding, stderr, stdout }, story) => ({
			calls: (tool: string) => {
				story.tell(`the client calls ${tool}`);
				return callTool(client, tool);
			},
			cancels: () => {
				story.tell("the client cancels the call");
				return holding.call === undefined ? Effect.die("Nothing holds the file") : Effect.asVoid(Fiber.interrupt(holding.call));
			},
			closes: () => {
				story.tell("the client closes the connection");
				return close;
			},
			errorOutput: () =>
				Effect.map(stderr, (text) =>
					text
						.split("\n")
						.filter((line) => /^[A-Z]+ \(#\d+\): /u.test(line) || line.includes("hunter2"))
						.map((line) => line.replace(/ \(#\d+\): \w+:/u, "")),
				),
			exitCode: () => Effect.map(exitCode, Number),
			holdsFile: (entries: number) =>
				Effect.gen(function* () {
					story.tell("the client calls holdFile, which does not end");
					holding.call = yield* Effect.forkScoped(callTool(client, "holdFile"));
					yield* callTool(client, "journal", { entries });
				}),
			journal: (entries: number) => callTool(client, "journal", { entries }),
			keptJournal: () => Effect.promise(() => readFile(files.journal, "utf8")).pipe(Effect.map((text) => text.trim().split("\n").join(", "))),
			reports: () => Effect.promise(() => readFile(files.reports, "utf8")),
			strayOutput: () =>
				Effect.sync(() =>
					stdout()
						.split("\n")
						.filter((line) => line !== "" && Option.isNone(isProtocolMessage(line))),
				),
			tools: () => listTools(client),
		}),
	});
}

export const stdioStory = stdioKit(McpProtocol.v2026_07_28);
export const olderClientStory = stdioKit(McpProtocol.v2025_11_25);

export const failingStart = storyKit({
	create: () => Effect.void,
	layer: NodeServices.layer,
	name: "a program that cannot start",
	stages: [],
	verbs: (_engine, story) => ({
		starts: () => {
			story.tell("the client starts a program that misses a setting");
			return runCommand(...programCommand("failingProgram.ts"));
		},
	}),
});
