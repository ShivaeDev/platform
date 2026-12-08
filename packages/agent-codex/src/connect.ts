import { Deferred, Effect, Schema, Stream } from "effect";
import { type BackendFailure, BackendUnavailable, ProtocolFailure, UnknownAcceptance } from "@shivaedev/agent/failures.ts";
import type { LineProcess } from "#ProcessSpawner.ts";
import type { RpcNotification } from "#rpc.ts";
import { Envelope, rejected } from "#rpcProtocol.ts";

interface Pending {
	readonly answer: Deferred.Deferred<unknown, BackendFailure>;
	readonly operationId: string | undefined;
}

interface Handlers {
	readonly exited: Effect.Effect<void>;
	readonly notified: (notification: RpcNotification) => Effect.Effect<void>;
	readonly serverRequest: (id: number | string, method: string, params: unknown) => Effect.Effect<void>;
}

const decodeEnvelope = Schema.decodeUnknownEffect(Schema.fromJsonString(Envelope));

function unavailable() {
	return new BackendUnavailable({ backend: "codex", message: "Codex app-server exited" });
}

function ambiguous(operationId: string, message: string) {
	return new UnknownAcceptance({ backend: "codex", message, operationId });
}

export const connect = Effect.fnUntraced(function* (child: LineProcess, timeoutMs: number, handlers: Handlers) {
	const pending = new Map<number, Pending>();
	let closed = false;
	let nextId = 0;
	function send(message: unknown) {
		return child.write(JSON.stringify(message));
	}
	function failAll(failure: (operationId: string | undefined) => BackendFailure) {
		return Effect.suspend(() => {
			const entries = [...pending.values()];
			pending.clear();
			return Effect.forEach(entries, (entry) => Deferred.fail(entry.answer, failure(entry.operationId)), { discard: true });
		});
	}
	function answer(envelope: typeof Envelope.Type) {
		return Effect.suspend(() => {
			if (typeof envelope.id !== "number") {
				return Effect.void;
			}
			const entry = pending.get(envelope.id);
			pending.delete(envelope.id);
			if (entry === undefined) {
				return Effect.void;
			}
			if (envelope.error === undefined) {
				return Deferred.succeed(entry.answer, envelope.result);
			}
			const error = rejected(envelope.error);
			return Deferred.fail(
				entry.answer,
				error._tag === "ProtocolFailure" && entry.operationId !== undefined
					? ambiguous(entry.operationId, "Invalid rejection after mutation")
					: error,
			);
		});
	}
	function dispatch(envelope: typeof Envelope.Type) {
		if (envelope.method === undefined) {
			return answer(envelope);
		}
		return envelope.id === undefined
			? handlers.notified({ method: envelope.method, params: envelope.params })
			: handlers.serverRequest(envelope.id, envelope.method, envelope.params);
	}
	const invalid = failAll((operationId) =>
		operationId === undefined
			? new ProtocolFailure({ backend: "codex", message: "Invalid Codex RPC envelope" })
			: ambiguous(operationId, "Invalid response after mutation"),
	);
	const exited = Effect.suspend(() => {
		closed = true;
		return failAll((operationId) =>
			operationId === undefined ? unavailable() : ambiguous(operationId, "Codex disconnected after submission; reconcile before retrying"),
		);
	});
	yield* Effect.forkScoped(
		child.stdout.pipe(
			Stream.map((line) => line.trim()),
			Stream.filter((line) => line.length > 0),
			Stream.runForEach((line) => decodeEnvelope(line).pipe(Effect.matchEffect({ onFailure: () => invalid, onSuccess: dispatch }))),
			Effect.andThen(child.exitCode),
			Effect.ignore,
			Effect.andThen(exited),
			Effect.andThen(handlers.exited),
		),
	);
	function request(method: string, params: unknown, operationId?: string) {
		return Effect.gen(function* () {
			if (closed) {
				return yield* unavailable();
			}
			nextId += 1;
			const id = nextId;
			const entry: Pending = { answer: yield* Deferred.make<unknown, BackendFailure>(), operationId };
			pending.set(id, entry);
			return yield* send({ id, method, params }).pipe(
				Effect.andThen(Deferred.await(entry.answer)),
				Effect.ensuring(Effect.sync(() => pending.delete(id))),
			);
		}).pipe(
			Effect.timeout(`${timeoutMs} millis`),
			Effect.catchTag("TimeoutError", () =>
				Effect.fail(
					operationId === undefined
						? new BackendUnavailable({ backend: "codex", message: `Codex ${method} timed out` })
						: ambiguous(operationId, `Codex ${method} timed out; reconcile before retrying`),
				),
			),
		);
	}
	return {
		deny: (id: number | string) => send({ error: { code: -32_601, message: "No approval handler configured" }, id }),
		notify: (method: string, params: unknown) => send({ method, params }),
		request,
		respond: (id: number | string, result: unknown) => send({ id, result }),
	};
});
