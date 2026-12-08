import process from "node:process";
import { Clock, Context, Deferred, Effect, Exit, Fiber, Option, PubSub, Queue, Schema, type Scope, Stream } from "effect";
import { BackendUnavailable } from "@shivaedev/agent/failures.ts";
import type { CodexConfiguration } from "#config.ts";
import { connect } from "#connect.ts";
import { handshake } from "#handshake.ts";
import { ProcessSpawner } from "#ProcessSpawner.ts";
import { DynamicToolCallParams } from "#protocol.ts";
import { residualApproval } from "#residualApproval.ts";
import type { RpcNotification } from "#rpc.ts";
import { tellCliVersionOnce } from "#tellCliVersionOnce.ts";
import { openThreadClaims } from "#threadClaims.ts";
export const openServer = Effect.fn("Codex.openServer")(function* (config: CodexConfiguration) {
	const spawner = yield* ProcessSpawner;
	const notifications = yield* PubSub.unbounded<RpcNotification>();
	const requests = yield* Queue.unbounded<{ id: number | string; method: string; params: unknown }>();
	const exited = yield* Deferred.make<void>();
	const child = yield* Effect.acquireRelease(
		spawner
			.spawn({ args: config.args ?? ["app-server"], command: config.command ?? "codex", cwd: config.cwd ?? process.cwd() })
			.pipe(Effect.mapError(() => new BackendUnavailable({ backend: "codex", message: "Could not start Codex app-server" }))),
		(processHandle) => processHandle.endInput,
	);
	yield* Effect.forkScoped(Stream.runForEach(child.stderr, (text) => Effect.logWarning("Codex app-server", { stderr: text })).pipe(Effect.ignore));
	const rpc = yield* connect(child, config.requestTimeoutMs ?? 30_000, {
		exited: Deferred.done(exited, Exit.void).pipe(Effect.asVoid),
		notified: (n) => PubSub.publish(notifications, n).pipe(Effect.asVoid),
		serverRequest: (id, method, params) =>
			PubSub.publish(notifications, { method, params }).pipe(Effect.andThen(Queue.offer(requests, { id, method, params })), Effect.asVoid),
	});
	const claims = openThreadClaims();
	const registrations = new Map<string, Scope.Scope>();
	const handle = Effect.fn("Codex.handle")(function* (request: { id: number | string; method: string; params: unknown }) {
		if (request.method === "currentTime/read") {
			const millis = yield* Clock.currentTimeMillis;
			yield* rpc.respond(request.id, { currentTimeAt: Math.floor(millis / 1000) });
			return;
		}
		const declined = residualApproval(request);
		if (declined._tag === "Some") {
			yield* rpc.respond(request.id, declined.value);
			return;
		}
		if (request.method !== "item/tool/call") {
			yield* rpc.deny(request.id);
			return;
		}
		const call = Schema.decodeUnknownOption(DynamicToolCallParams)(request.params);
		const tool =
			Option.isSome(call) && registrations.has(call.value.threadId)
				? config.tools?.find((candidate) => candidate.name === call.value.tool)
				: undefined;
		const callScope = Option.isSome(call) ? registrations.get(call.value.threadId) : undefined;
		const outcome =
			tool !== undefined && Option.isSome(call) && callScope !== undefined
				? yield* tool.execute(call.value.arguments, call.value.callId).pipe(
						Effect.forkIn(callScope),
						Effect.flatMap(Fiber.await),
						Effect.map((exit) => (Exit.isSuccess(exit) ? exit.value : { ok: false, text: "The session closed or tool execution failed" })),
					)
				: { ok: false, text: "No registered tool for this thread" };
		yield* rpc.respond(request.id, { contentItems: [{ text: outcome.text, type: "inputText" }], success: outcome.ok });
	});
	yield* Effect.forkScoped(
		Queue.take(requests).pipe(
			Effect.flatMap((request) => Effect.forkScoped(handle(request))),
			Effect.forever,
		),
	);
	const version = yield* handshake(rpc.request);
	yield* rpc.notify("initialized", {});
	const tell = yield* tellCliVersionOnce;
	yield* tell(version);
	return { ...rpc, claims, exited: Deferred.await(exited), notifications, registrations };
});
export type CodexServer = Effect.Success<ReturnType<typeof openServer>>;

export class AppServer extends Context.Service<AppServer, CodexServer>()("@shivaedev/agent-codex/AppServer") {}
