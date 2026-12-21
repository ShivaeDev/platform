import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { ByteSize, Context, Effect, Layer } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import type * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import type { PgBossInspection } from "@shivaedev/jobs/server/inspection.ts";
import type { PgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import type { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { LogRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import type { PushDevices } from "#server/PushDevices.ts";
import type { PushAnswer } from "#server/pushAnswerRoute.ts";
import type { pushPhones } from "#server/pushPhones.ts";
import type { fakeApns } from "#test/fakeApns.ts";
import { Notes } from "#test/fixture.ts";
import type { ProviderKeys } from "#test/providerKeys.ts";

export type NoteAnswer = PushAnswer<{ readonly noteId: string }>;

export interface PushEngine {
	readonly answers: { failures: number; readonly handled: NoteAnswer[] };
	readonly apns: { readonly production: Effect.Success<ReturnType<typeof fakeApns>>; readonly sandbox: Effect.Success<ReturnType<typeof fakeApns>> };
	environment: Record<string, string>;
	failures: readonly { readonly failure: string }[];
	readonly fcm: Effect.Success<ReturnType<typeof fakeHttpService>>;
	readonly keys: ProviderKeys;
	readonly logs: LogRecorder;
	readonly origin: string;
	readonly phones: Effect.Success<ReturnType<typeof pushPhones>>;
	process: Layer.Layer<never>;
	readonly producer: Context.Context<
		Layer.Success<typeof Notes.producerLayer> | Layer.Success<typeof PgBossInspection.layer> | Layer.Success<typeof PushDevices.layer>
	>;
	readonly sql: Context.Context<SqlClient.SqlClient | Reactivity.Reactivity>;
	readonly testing: PgBossTesting;
	transport: "phones" | "providers";
	worker: Context.Context<never> | undefined;
}

// appHost's default body limit, which the answer route needs from a server built outside it.
const hostRequestLimit = HttpRouter.middleware(
	(effect) => Effect.provideService(effect, HttpIncomingMessage.MaxBodySize, ByteSize.bytes(1024 * 1024)),
	{ global: true },
);

export const serveAnswers = Effect.fnUntraced(function* (answers: PushEngine["answers"]) {
	const database = yield* Effect.context<SqlClient.SqlClient | Reactivity.Reactivity>();
	const server = yield* Layer.build(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 }));
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(server));
	if (!NetAddress.isInetAddress(address)) {
		return yield* Effect.die("Push stories need a TCP listener");
	}
	const route = Notes.answerRoute((answer) =>
		Effect.gen(function* () {
			if (answers.failures > 0) {
				answers.failures -= 1;
				return yield* Effect.die("the app's answer handler failed");
			}
			answers.handled.push(answer);
			return answer.action === "log" ? { body: `Note ${answer.data.noteId} is logged`, title: "Logged" } : undefined;
		}),
	);
	yield* Layer.build(HttpRouter.serve(Layer.merge(route, hostRequestLimit), { disableListenLog: true, disableLogger: true })).pipe(
		Effect.provideContext(Context.merge(server, database)),
	);
	return `http://127.0.0.1:${address.port}`;
});
