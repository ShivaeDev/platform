import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Deferred, Effect, Fiber, Queue, Ref, Schema } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { DuplicateRegistration } from "#DuplicateRegistration.ts";
import { call, connect, textOf, tool } from "#test/requests/client.ts";
import { confirmTools } from "#test/requests/confirmTools.ts";
import { audiencesSharing, type Registration, search } from "#test/requests/duplicates.ts";
import { endpointRoutes, serveRoutes, startServer } from "#test/requests/startServer.ts";
import { CallerAnswer, requestTools } from "#test/requests/tools.ts";
import { toolAnswer } from "#test/toolAnswer.ts";

const start = Effect.fnUntraced(function* () {
	const directory = yield* Effect.acquireRelease(
		Effect.promise(() => mkdtemp(join(tmpdir(), "mcp-resource-"))),
		(temporary) => Effect.promise(() => rm(temporary, { force: true, recursive: true })),
	);
	const file = join(directory, "resource.txt");
	yield* Effect.promise(() => writeFile(file, "resource contents"));
	const tools = yield* requestTools(file);
	const host = yield* startServer({ confirm: [{ tools: confirmTools }], first: [{ tools: tools.tools }], second: [{ tools: tools.otherTools }] });
	const first = `${host}/first`;
	const second = `${host}/second`;
	const clients = {
		alice: yield* connect(first, "alice"),
		bob: yield* connect(first, "bob"),
		second: yield* connect(second, "alice"),
	};
	const elicits = { elicitation: { form: {} } };
	const confirming = { alice: yield* connect(`${host}/confirm`, "alice", elicits), bob: yield* connect(`${host}/confirm`, "bob", elicits) };
	return { ...tools, clients, confirming };
});

type Engine = Effect.Success<ReturnType<typeof start>>;
type Person = "alice" | "bob";

export const requestsStory = storyKit({
	create: start,
	name: "MCP request isolation over HTTP",
	stages: [],
	verbs: (engine: Engine, story) => {
		const calls = new Map<Person, Fiber.Fiber<typeof CallerAnswer.Type, unknown>>();
		let pending: Fiber.Fiber<unknown, unknown> | undefined;
		const states = new Map<Person, string>();
		return {
			abortResourceCall: () => {
				story.tell("alice aborts the in-flight call");
				return pending === undefined ? Effect.die("Resource call has not started") : Fiber.interrupt(pending);
			},
			asksToDelete: (name: Person, note: string) => {
				story.tell(`${name} calls deleteNote for ${note}`);
				return engine.confirming[name].callTool({ arguments: { note }, tool: tool("deleteNote") }).pipe(
					Effect.as("answered without asking"),
					Effect.catchReason("McpClientError", "InputRequiredError", ({ result }) => {
						const request = result.inputRequests?.confirm;
						if (result.requestState !== undefined) {
							states.set(name, result.requestState);
						}
						return Effect.succeed(request?.method === "elicitation/create" ? String(request.params.message) : "asked for something else");
					}),
				);
			},
			builds: () => Effect.map(Ref.get(engine.builds), (count) => (count === 1 ? "built once" : `built ${count} times`)),
			callerAnswer: (name: Person) => {
				const fiber = calls.get(name);
				return fiber === undefined ? Effect.die("Caller has not started") : Fiber.join(fiber);
			},
			callOn: (server: "first" | "second", name: string) => {
				story.tell(`alice calls ${name} on the ${server} server`);
				return call(server === "first" ? engine.clients.alice : engine.clients.second, name);
			},
			confirmsWithStateOf: (name: Person, owner: Person) => {
				story.tell(`${name} confirms deleteNote with the request state ${owner}'s call returned`);
				const requestState = states.get(owner);
				if (requestState === undefined) {
					return Effect.die(`${owner} has not been asked to confirm`);
				}
				const inputResponses = { confirm: { action: "accept", content: {} } } as const;
				const answer = engine.confirming[name].callTool({ arguments: { note: "ignored" }, inputResponses, requestState, tool: tool("deleteNote") });
				return Effect.map(answer, textOf);
			},
			endpointStartFor: (registration: Registration) => {
				story.tell(`an endpoint starts whose two audiences both register the same ${registration}`);
				return startServer({ mcp: audiencesSharing(registration) }).pipe(
					Effect.as("started"),
					Effect.catchDefect((defect) => Effect.succeed(defect instanceof DuplicateRegistration ? defect.message : `failed: ${String(defect)}`)),
				);
			},
			readResource: () => {
				story.tell("alice calls readResource again without waiting");
				return toolAnswer(engine.clients.alice, "readResource", Schema.String, { wait: false });
			},
			resourceReleased: () => Deferred.await(engine.released),
			resourceState: () => Effect.map(Deferred.await(engine.acquired), (handle) => (handle.fd === -1 ? "closed" : "open")),
			resumeCallers: () => {
				story.tell("both waiting handlers resume");
				return Deferred.succeed(engine.resume, undefined);
			},
			reusedRoutesTools: () =>
				Effect.gen(function* () {
					story.tell("one mcpRoutes value is built into two hosts and alice lists the tools on each");
					const routes = endpointRoutes("mcp", [{ tools: search("everyone") }]);
					const hosts = [yield* serveRoutes(routes), yield* serveRoutes(routes)];
					return yield* Effect.forEach(hosts, (host) =>
						Effect.flatMap(connect(`${host}/mcp`, "alice"), (client) => Effect.map(client.listTools(), (tools) => tools.map(({ name }) => name))),
					);
				}).pipe(
					Effect.catchDefect((defect) => Effect.succeed(defect instanceof DuplicateRegistration ? defect.message : `failed: ${String(defect)}`)),
				),
			startCaller: (name: Person) =>
				Effect.gen(function* () {
					story.tell(`${name} calls caller and waits inside its handler`);
					const fiber = yield* engine.clients[name].callTool({ schema: CallerAnswer, tool: tool("caller") }).pipe(Effect.forkScoped);
					calls.set(name, fiber);
					yield* Queue.take(engine.entered);
				}),
			startResourceCall: () =>
				Effect.gen(function* () {
					story.tell("alice calls readResource and waits with an open file");
					pending = yield* toolAnswer(engine.clients.alice, "readResource", Schema.String, { wait: true }).pipe(Effect.forkScoped);
					yield* Deferred.await(engine.acquired);
				}),
			toolsOn: (server: "first" | "second") =>
				Effect.map((server === "first" ? engine.clients.alice : engine.clients.second).listTools(), (tools) => tools.map(({ name }) => name)),
		};
	},
});
