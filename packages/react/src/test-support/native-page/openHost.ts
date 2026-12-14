import { ConfigProvider, Context, Effect, Layer, Option, Schema } from "effect";
import { type Headers, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { NativeOrigins } from "@shivaedev/identity/server/NativeOrigins.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";

export const CREDENTIAL = "alice-signed-credential";
export const COOKIE = "session=alice-browser-session";

function signedIn(headers: Headers.Headers) {
	return headers.authorization === `Bearer ${CREDENTIAL}` || headers.cookie === COOKIE;
}

export const openHost = Effect.fnUntraced(function* (nativeOrigins: readonly string[], requireSession = false) {
	const collector = yield* otlpReceiver();
	const recorder = yield* logRecorder;
	const presented: { readonly authorization: string | undefined; readonly cookie: string | undefined }[] = [];
	const context = yield* Layer.build(
		appHost({
			browserErrors: { includeUserId: requireSession, log: true, requireSession },
			browserTraces: true,
			config: { port: 0 },
			sessions: Layer.succeed(SessionPolicy, {
				nativeOrigins: yield* Schema.decodeUnknownEffect(NativeOrigins)(nativeOrigins),
				origin: () => true,
				provider: {
					get: (headers) =>
						Effect.sync(() => {
							presented.push({ authorization: headers.authorization, cookie: headers.cookie });
							return signedIn(headers) ? Option.some({ user: { id: "alice" } }) : Option.none();
						}),
				},
			}),
		}).pipe(
			Layer.provide(recorder.layer),
			Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "OTEL_EXPORTER_OTLP_ENDPOINT": collector.url } }))),
		),
	);
	const { address } = Context.get(context, HttpServer.HttpServer);
	if (!NetAddress.isInetAddress(address)) {
		return yield* Effect.die(new Error("Expected a TCP host"));
	}
	return { collector, presented, recorder, url: `http://127.0.0.1:${address.port}` };
});
