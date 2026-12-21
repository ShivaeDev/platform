import { request } from "node:http";
import { Effect, Fiber, Layer, Result } from "effect";
import { FetchHttpClient } from "effect/http";
import { OtlpSerialization, OtlpTracer } from "effect/observability";
import { TestClock } from "effect/testing";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";
import { answered, decodedErrorWords, resultOf } from "@shivaedev/test-story/server/answers.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { SESSION_LOOKUP_TIMEOUT } from "#prerenderedPages.ts";
import { call, post } from "#test/app-host/fixture.ts";
import { healthVerbs } from "#test/app-host/healthVerbs.ts";
import { createInvite } from "#test/app-host/invites.ts";
import { directPing, ping } from "#test/app-host/ping.ts";
import { postBody } from "#test/app-host/postBody.ts";
import { callPublicFailure } from "#test/app-host/publicFailureRpc.ts";
import { rawTarget } from "#test/app-host/rawTarget.ts";
import { type HostState, io } from "#test/app-host/state.ts";

type Headers = Readonly<Record<string, string>>;

export function requests(state: HostState, tell: (line: string) => void) {
	function greet(token: string, reject: boolean, headers: Headers) {
		return io(() => call(state.url, token, reject, headers)).pipe(Effect.map((result) => resultOf(result, decodedErrorWords)));
	}
	function fetched(path: string, init?: RequestInit) {
		return io(async () => {
			const response = await fetch(`${state.url}${path}`, init);
			return { body: await response.text(), headers: response.headers, status: response.status };
		});
	}
	function recordedNdjson(body: string, chunked: boolean) {
		return io(async () => {
			const response = await postNdjson(state.url, body, chunked);
			state.response = { body: response.body, cacheControl: null, status: response.status };
			return response;
		});
	}
	return {
		callRpc: (tag: string, payload: unknown) => {
			tell(`a client calls the ${tag} RPC over NDJSON`);
			return recordedNdjson(`${JSON.stringify({ _tag: "Request", headers: [], id: "1", payload, tag })}\n`, false);
		},
		callRpcs: (calls: readonly { readonly id: string | number; readonly payload: unknown; readonly tag: string }[]) => {
			tell(`a client sends ${calls.map(({ id, tag }) => `${tag} as request ${id}`).join(", ")} in one NDJSON batch`);
			return recordedNdjson(calls.map((value) => `${JSON.stringify({ _tag: "Request", headers: [], ...value })}\n`).join(""), false);
		},
		createInvite: () => {
			tell("the native RPC client requests an invite code");
			return createInvite(state.url);
		},
		directPing: () => {
			tell("an independent native RPC server serves the shared group without host middleware");
			return directPing();
		},
		greet: (viewer: string, headers: Headers = {}) => {
			tell(`${viewer} calls the greeting RPC`);
			return greet(viewer, false, headers);
		},
		greetDuringSessionOutage: (headers: Headers = {}) => {
			tell("the greeting RPC arrives while the session store is unavailable");
			return greet("outage", false, headers);
		},
		greetSignedOut: (headers: Headers = {}) => {
			tell("a signed-out client calls the greeting RPC");
			return greet("", false, headers);
		},
		greetWithTakenName: (viewer: string, headers: Headers = {}) => {
			tell(`${viewer} calls the greeting RPC with a name that is taken`);
			return greet(viewer, true, headers);
		},
		...healthVerbs(state, tell),
		exportBrowserSpan: () => {
			tell("a browser-style Effect OTLP tracer exports a span with JSON to the host's browser trace route");
			const tracer = OtlpTracer.layer({ resource: { serviceName: "browser-app" }, url: `${state.url}${BROWSER_TRACES_PATH}` }).pipe(
				Layer.provide(OtlpSerialization.layerJson),
				Layer.provide(FetchHttpClient.layer),
			);
			const span = Effect.void.pipe(
				Effect.withSpan("browser render", {
					attributes: {
						"app.note": "kept-browser-note",
						password: "hidden-browser-password",
						"url.full": "https://app.example/notes?token=hidden-browser-url-token",
						"url.query": "draft=hidden-browser-query",
					},
				}),
			);
			return io(() => Effect.runPromise(Effect.provide(span, tracer)));
		},
		httpAnswer: () => fetched("/").pipe(Effect.match({ onFailure: () => "refuses connections", onSuccess: () => "answers" })),
		ping: (options?: Parameters<typeof ping>[1]) => {
			tell(`the native RPC client pings ${state.rpcPath}`);
			return io(() => ping(`${state.url}${state.rpcPath}`, options));
		},
		pingOutcome: (options?: Parameters<typeof ping>[1]) => {
			tell(`the native RPC client pings ${state.rpcPath}${options?.authenticated ? " through the authenticated group" : ""}`);
			return answered(io(() => ping(`${state.url}${state.rpcPath}`, options)));
		},
		postBrowserTraces: (body: string, contentType = "application/json") => {
			tell(`the browser posts ${contentType} to the host's browser trace route`);
			return fetched(BROWSER_TRACES_PATH, { body, headers: { "content-type": contentType }, method: "POST" }).pipe(
				Effect.map(({ status }) => status),
			);
		},
		postBytes: (chunks: readonly Uint8Array[], options?: Parameters<typeof postBody>[3]) => {
			tell(`a keep-alive client posts ${chunks.reduce((total, chunk) => total + chunk.byteLength, 0)} body bytes`);
			return io(() => {
				if (state.agent === undefined) {
					throw new Error("Declare boundedBody before posting bytes");
				}
				return postBody(state.url, state.agent, chunks, options);
			});
		},
		postNdjson: (body: string, options: { readonly chunked?: boolean } = {}) => {
			tell(`a client posts ${Buffer.byteLength(body)} bytes of NDJSON to /rpc${options.chunked ? " in chunks" : ""}`);
			return recordedNdjson(body, options.chunked ?? false);
		},
		postRpc: (headers: Headers) => {
			tell(`a raw RPC post arrives with ${JSON.stringify(headers)}`);
			return io(async () => {
				const status = await post(state.url, headers);
				state.response = { cacheControl: null, status };
				return status;
			});
		},
		preflight: (path: string, method: string) => {
			tell(`https://reader.example sends a CORS preflight for ${method} ${path}`);
			return fetched(path, { headers: { "access-control-request-method": method, origin: "https://reader.example" }, method: "OPTIONS" }).pipe(
				Effect.map(({ headers, status }) => ({
					allowedMethods: headers.get("access-control-allow-methods"),
					allowedOrigin: headers.get("access-control-allow-origin"),
					status,
				})),
			);
		},
		problem: (path: string, init?: RequestInit) => {
			tell(`${init?.method ?? "GET"} ${path} and read the problem it answers`);
			return Effect.map(fetched(path, init), ({ body, headers, status }) => ({
				contentType: headers.get("content-type"),
				problem: body === "" ? undefined : JSON.parse(body),
				status,
			}));
		},
		publicFailure: (payload: Parameters<typeof callPublicFailure>[1]) => {
			tell("the native RPC client calls an RPC that fails with public data");
			return io(() => callPublicFailure(state.url, payload)).pipe(
				Effect.map((result) => (Result.isFailure(result) ? result.failure : "succeeded instead of failing")),
			);
		},
		publicFailureOnTheWire: (payload: Parameters<typeof callPublicFailure>[1]) => {
			tell("a raw NDJSON post calls the RPC that fails with public data");
			const message = { _tag: "Request", headers: [], id: "1", payload, tag: "publicFailure" };
			return io(() => postNdjson(state.url, `${JSON.stringify(message)}\n`, false)).pipe(Effect.map(({ body }) => body));
		},
		rawTargetRequest: (target: string) => {
			tell(`a client sends GET ${target} over a raw socket`);
			return io(() => rawTarget(state.url, target));
		},
		reportBrowserError: (message: string, options?: { readonly kind?: string; readonly stack?: string; readonly headers?: Headers }) => {
			tell("the browser reports an uncaught error over HTTP");
			return fetched("/_platform/errors", {
				body: JSON.stringify({
					kind: options?.kind ?? "error",
					message,
					stack: options?.stack,
					url: `${state.url}/orders/12345/items?token=hidden-url-token`,
				}),
				headers: { "content-type": "application/json", ...options?.headers },
				method: "POST",
			});
		},
		request: (path = "/", init?: RequestInit) => {
			tell(`${init?.method ?? "GET"} ${path}`);
			return fetched(path, init);
		},
		requestWhileSessionLookupStalls: (path: string, init?: RequestInit) => {
			tell(`${init?.method ?? "GET"} ${path} while the session lookup stalls past its ${SESSION_LOOKUP_TIMEOUT} bound`);
			return Effect.gen(function* () {
				const answer = yield* fetched(path, init).pipe(Effect.forkChild);
				yield* untilTimer(SESSION_LOOKUP_TIMEOUT);
				yield* TestClock.adjust(SESSION_LOOKUP_TIMEOUT);
				return yield* Fiber.join(answer);
			});
		},
	};
}

function postNdjson(url: string, body: string, chunked: boolean) {
	return new Promise<{ status: number; body: string }>((resolve, reject) => {
		const outgoing = request(
			`${url}/rpc`,
			{
				headers: {
					"content-type": "application/ndjson",
					...(chunked ? { "transfer-encoding": "chunked" } : { "content-length": Buffer.byteLength(body) }),
				},
				method: "POST",
			},
			(response) => {
				let received = "";
				response.setEncoding("utf8");
				response.on("data", (chunk: string) => {
					received += chunk;
				});
				response.on("end", () => resolve({ body: received, status: response.statusCode ?? 0 }));
			},
		);
		outgoing.on("error", reject);
		outgoing.write(body);
		outgoing.end();
	});
}
