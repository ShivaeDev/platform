import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { NodeServices } from "@effect/platform-node";
import { Deferred, Effect, Exit, Fiber, Layer, Option, Schema, Scope, Stream } from "effect";
import { McpClient, McpProtocol, McpSchema } from "effect/ai";
import type { McpClientError } from "effect/ai/McpClientError";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Answer } from "#test/Answer.ts";
import { connect, tool } from "#test/requests/client.ts";
import { startServer } from "#test/requests/startServer.ts";
import { resourceFile, resourceTools } from "#test/stdio/tools.ts";

const spawnServer = Effect.fnUntraced(function* (
	protocol: typeof McpProtocol.v2025_11_25 | typeof McpProtocol.v2026_07_28,
	script: string,
	argument: string,
) {
	const storyScope = yield* Effect.scope;
	const scope = yield* Scope.make();
	yield* Effect.addFinalizer(() => Scope.close(scope, Exit.void));
	const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
	const spawned = yield* Deferred.make<{ readonly child: ChildProcessSpawner.ChildProcessHandle; readonly stderr: Fiber.Fiber<string, unknown> }>();
	const stdoutRead: Uint8Array[] = [];
	// The kit reads stderr to its end itself and keeps a copy of what the client reads from stdout, so stories see each stream whole.
	const observed = ChildProcessSpawner.make((command) =>
		spawner.spawn(command).pipe(
			Effect.tap((handle) =>
				Stream.mkString(Stream.decodeText(handle.stderr)).pipe(
					Effect.forkIn(storyScope),
					Effect.flatMap((reader) => Deferred.succeed(spawned, { child: handle, stderr: reader })),
				),
			),
			Effect.map((handle) =>
				ChildProcessSpawner.makeHandle({
					...handle,
					stderr: Stream.empty,
					stdout: Stream.tap(handle.stdout, (chunk) => Effect.sync(() => stdoutRead.push(chunk))),
				}),
			),
		),
	);
	const client = yield* McpClient.make({ name: "Resource client", version: "1" }).pipe(
		Effect.provideServiceEffect(
			McpClient.Transport,
			McpClient.stdio({
				command: ChildProcess.make(process.execPath, ["--conditions=@shivaedev/source", fileURLToPath(new URL(script, import.meta.url)), argument]),
				protocol,
			}),
		),
		Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, observed),
		Effect.provideService(Scope.Scope, scope),
	);
	const { child, stderr } = yield* Deferred.await(spawned);
	return { child, client, scope, stderr: Fiber.join(stderr), stdout: () => Buffer.concat(stdoutRead).toString("utf8") };
});

const temporaryDirectory = Effect.acquireRelease(
	Effect.promise(() => mkdtemp(join(tmpdir(), "mcp-stdio-"))),
	(temporary) => Effect.promise(() => rm(temporary, { force: true, recursive: true })),
);

const start = Effect.fnUntraced(function* (protocol: typeof McpProtocol.v2025_11_25 | typeof McpProtocol.v2026_07_28) {
	const file = join(yield* temporaryDirectory, "resource.txt");
	yield* Effect.promise(() => writeFile(file, "resource contents"));
	return { ...(yield* spawnServer(protocol, "./process.ts", file)), file };
});

type Engine = Effect.Success<ReturnType<typeof start>>;

const definition = {
	inspect: (engine: Engine) => ({ resource: engine.file }),
	layer: NodeServices.layer,
	name: "MCP tools over stdio",
	stages: [],
	verbs: (engine: Engine, story: { readonly tell: (line: string) => void }) => {
		let pending: Fiber.Fiber<typeof Answer.Type, McpClientError> | undefined;
		return {
			cancelCall: () => {
				story.tell("the client cancels its in-flight tool call");
				return pending === undefined ? Effect.die("Start the resource call first") : Fiber.interrupt(pending).pipe(Effect.asVoid);
			},
			close: () => {
				story.tell("the client closes its stdio connection");
				return Scope.close(engine.scope, Exit.void);
			},
			definitions: () => engine.client.listTools(),
			exitStatus: () => engine.child.exitCode.pipe(Effect.map((code) => (Number(code) === 130 ? "interrupted" : `exited ${code}`))),
			httpDefinitions: () =>
				Effect.gen(function* () {
					const host = yield* startServer({ mcp: [{ tools: resourceTools.pipe(Layer.provide(resourceFile(engine.file).layer)) }] });
					const client = yield* connect(`${host}/mcp`, "alice");
					return yield* client.listTools();
				}),
			readResource: () => {
				story.tell("the client calls readResource");
				return engine.client.callTool({ schema: Answer, tool: tool("readResource") }).pipe(Effect.map(({ text }) => text));
			},
			resourceState: (released: boolean) =>
				engine.client.callTool({ arguments: { released }, schema: Answer, tool: tool("resourceState") }).pipe(Effect.map(({ text }) => text)),
			serverIsRunning: () => engine.child.isRunning,
			startResourceCall: () =>
				Effect.gen(function* () {
					story.tell("the client starts holdResource");
					pending = yield* engine.client.callTool({ schema: Answer, tool: tool("holdResource") }).pipe(Effect.forkScoped);
				}),
			storedRelease: () => Effect.promise(() => readFile(`${engine.file}.released`, "utf8")),
			tools: () => Effect.map(engine.client.listTools(), (tools) => tools.map(({ name }) => name)),
		};
	},
};

export const stdioStory = storyKit({ ...definition, create: () => start(McpProtocol.v2025_11_25) });
export const modernStdioStory = storyKit({ ...definition, create: () => start(McpProtocol.v2026_07_28) });

const startFailing = Effect.fnUntraced(function* () {
	const { exitCode, stderr, stdout } = yield* runCommand(process.execPath, [
		"--conditions=@shivaedev/source",
		fileURLToPath(new URL("./failingProcess.ts", import.meta.url)),
	]);
	return { code: exitCode, stderr, stdout };
});

export const failingStdioStory = storyKit({
	create: startFailing,
	inspect: (engine: Effect.Success<ReturnType<typeof startFailing>>) => engine,
	layer: NodeServices.layer,
	name: "An MCP stdio server whose Layer fails at startup",
	stages: [],
	verbs: (engine: Effect.Success<ReturnType<typeof startFailing>>) => ({
		exitStatus: () => Effect.succeed(`exited ${engine.code}`),
		stderrMentions: (text: string) => Effect.succeed(engine.stderr.includes(text)),
		stdout: () => Effect.succeed(engine.stdout),
	}),
});

const decodeJsonRpc = Schema.decodeUnknownOption(Schema.fromJsonString(McpSchema.JsonRpcMessage));

const startLedger = Effect.fnUntraced(function* () {
	const reports = join(yield* temporaryDirectory, "reports.log");
	yield* Effect.promise(() => writeFile(reports, ""));
	return { ...(yield* spawnServer(McpProtocol.v2026_07_28, "./ledgerProcess.ts", reports)), reports };
});

export const ledgerStdioStory = storyKit({
	create: startLedger,
	inspect: (engine: Effect.Success<ReturnType<typeof startLedger>>) => ({ reports: engine.reports }),
	layer: NodeServices.layer,
	name: "An MCP stdio server whose ledger tool dies",
	stages: [],
	verbs: (engine: Effect.Success<ReturnType<typeof startLedger>>, story: { readonly tell: (line: string) => void }) => ({
		applicationReports: () => Effect.promise(() => readFile(engine.reports, "utf8")),
		close: () => {
			story.tell("the client closes its stdio connection");
			return Scope.close(engine.scope, Exit.void);
		},
		reconcile: () => {
			story.tell("the client calls reconcile");
			return engine.client.callTool({ schema: Answer, tool: tool("reconcile") }).pipe(
				Effect.map(({ text }) => text),
				Effect.catchReason("McpClientError", "ToolError", (reason) =>
					Effect.succeed({ failed: reason.result.content.map((content) => (content.type === "text" ? content.text : content.type)).join("\n") }),
				),
			);
		},
		stderrMentions: (text: string) => Effect.map(engine.stderr, (stderr) => stderr.includes(text)),
		stdoutLines: () =>
			Effect.sync(() =>
				engine
					.stdout()
					.split("\n")
					.filter((line) => line !== "")
					.map((line) => (Option.isSome(decodeJsonRpc(line)) ? "JSON-RPC message" : line)),
			),
	}),
});
