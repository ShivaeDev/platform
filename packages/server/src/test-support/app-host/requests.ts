import { request } from "node:http";
import { Effect, Result } from "effect";
import { ping } from "#test/app-host/ping.ts";
import { callPublicFailure } from "#test/app-host/publicFailureRpc.ts";
import { rawTarget } from "#test/app-host/rawTarget.ts";
import { type HostState, io } from "#test/app-host/state.ts";

export function requests(state: HostState, tell: (line: string) => void) {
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

		httpAnswer: () => fetched("/").pipe(Effect.match({ onFailure: () => "refuses connections", onSuccess: () => "answers" })),
		ping: () => {
			tell("the native RPC client pings /rpc");
			return io(() => ping(`${state.url}/rpc`));
		},

		postNdjson: (body: string, options: { readonly chunked?: boolean } = {}) => {
			tell(`a client posts ${Buffer.byteLength(body)} bytes of NDJSON to /rpc${options.chunked ? " in chunks" : ""}`);
			return recordedNdjson(body, options.chunked ?? false);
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

		publicFailure: (payload: Parameters<typeof callPublicFailure>[1]) => {
			tell("the native RPC client calls an RPC that fails with public data");
			return io(() => callPublicFailure(state.url, payload)).pipe(
				Effect.map((result) => (Result.isFailure(result) ? result.failure : "succeeded instead of failing")),
			);
		},
		rawTargetRequest: (target: string) => {
			tell(`a client sends GET ${target} over a raw socket`);
			return io(() => rawTarget(state.url, target));
		},
		reportBrowserError: (message: string) => {
			tell("the browser reports an uncaught error over HTTP");
			return fetched("/_platform/errors", {
				body: JSON.stringify({ kind: "error", message, url: `${state.url}/orders` }),
				headers: { "content-type": "application/json" },
				method: "POST",
			});
		},

		request: (path = "/", init?: RequestInit) => {
			tell(`${init?.method ?? "GET"} ${path}`);
			return fetched(path, init);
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
