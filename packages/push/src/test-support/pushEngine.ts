import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { ByteSize, Context, Effect, Layer } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServer } from "effect/http";
import type * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import { Identity } from "@shivaedev/identity/identity.ts";
import type { RegisteredQueues } from "@shivaedev/jobs/server/definition.ts";
import type { PgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import type { LogRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import type { pushPhones } from "#server/pushPhones.ts";
import type { fakeApns } from "#test/fakeApns.ts";
import type { fakeFcm } from "#test/fakeFcm.ts";
import { type NoteAnswer, Notes } from "#test/fixture.ts";
import type { ProviderKeys } from "#test/providerKeys.ts";

export interface HandledAnswer {
	readonly answer: NoteAnswer;
	readonly owner: string;
}

export interface PushEngine {
	readonly answers: { failures: number; readonly handled: HandledAnswer[] };
	readonly apns: { readonly production: Effect.Success<ReturnType<typeof fakeApns>>; readonly sandbox: Effect.Success<ReturnType<typeof fakeApns>> };
	readonly endedSessions: Set<string>;
	environment: Readonly<Record<string, string | undefined>>;
	readonly fcm: Effect.Success<ReturnType<typeof fakeFcm>>;
	readonly keys: ProviderKeys;
	readonly logs: LogRecorder;
	readonly origin: string;
	readonly phoneNames: string[];
	readonly phones: Effect.Success<ReturnType<typeof pushPhones>>;
	process: Layer.Layer<never>;
	readonly producer: Context.Context<Layer.Success<typeof Notes.registration.services> | RegisteredQueues<(typeof Notes.registration.jobs)[number]>>;
	readonly sql: Context.Context<SqlClient.SqlClient | Reactivity.Reactivity>;
	readonly testing: PgBossTesting;
	transport: "phones" | "providers";
	worker: Context.Context<never> | undefined;
}

// webHost's default body limit, which the answer route needs from a server built outside it.
const hostRequestLimit = HttpRouter.middleware(
	(effect) => Effect.provideService(effect, HttpIncomingMessage.MaxBodySize, ByteSize.bytes(1024 * 1024)),
	{ global: true },
);

export const serveAnswers = Effect.fnUntraced(function* (answers: PushEngine["answers"]) {
	const database = yield* Effect.context<SqlClient.SqlClient | Reactivity.Reactivity>();
	const server = yield* Layer.build(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 }));
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(server));
	const handled = Effect.fnUntraced(function* (answer: NoteAnswer) {
		if (answers.failures > 0) {
			answers.failures -= 1;
			return yield* Effect.die("the app's answer handler failed");
		}
		answers.handled.push({ answer, owner: (yield* Identity).id });
	});
	const route = Notes.answerRoute({
		Dismiss: handled,
		Log: (answer) => Effect.as(handled(answer), { body: `Note ${answer.noteId} is logged`, title: "Logged" }),
		Tell: (answer) => Effect.as(handled(answer), { body: answer.text, title: "Logged" }),
	});
	yield* Layer.build(HttpRouter.serve(Layer.merge(route, hostRequestLimit), { disableListenLog: true, disableLogger: true })).pipe(
		Effect.provideContext(Context.merge(server, database)),
	);
	return HttpServer.formatAddress(address);
});
