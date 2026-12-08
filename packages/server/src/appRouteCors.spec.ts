import { expect } from "vitest";
import { corsResponse } from "#test/app-host/siblingOrigins.ts";
import { host } from "#test/app-host/story.ts";
import { trustedOriginRoutes } from "#test/app-host/trustedOriginRoutes.ts";

const TRUSTED = "https://app.example.com";
const UNTRUSTED = "https://elsewhere.example";
const NATIVE = "capacitor://localhost";
const preflight = { "access-control-request-headers": "content-type", "access-control-request-method": "POST" };

for (const path of ["/api/export", "/api/me"]) {
	host.it(
		`a trusted origin's preflight on ${path} is answered with its exact origin and credentials, though the route declares no CORS`,
		[trustedOriginRoutes([TRUSTED])],
		function* ({ request }) {
			const response = yield* request(path, { headers: { ...preflight, origin: TRUSTED }, method: "OPTIONS" });

			expect(corsResponse(response)).toStrictEqual({
				credentials: "true",
				headers: "content-type",
				methods: "GET, HEAD, PUT, PATCH, POST, DELETE",
				origin: TRUSTED,
				status: 204,
			});
		},
	);
}

host.it("a trusted origin's request reaches the handler with credentialed CORS", [trustedOriginRoutes([TRUSTED])], function* ({ request }) {
	const response = yield* request("/api/me", { headers: { origin: TRUSTED }, method: "GET" });

	expect(corsResponse(response)).toMatchObject({ credentials: "true", origin: TRUSTED, status: 200 });
	expect(response.body).toBe("me");
});

host.it("an untrusted origin's preflight is refused", [trustedOriginRoutes([TRUSTED])], function* ({ request }) {
	const response = yield* request("/api/export", { headers: { ...preflight, origin: UNTRUSTED }, method: "OPTIONS" });

	expect(corsResponse(response)).toStrictEqual({ credentials: null, headers: null, methods: null, origin: null, status: 403 });
});

for (const [label, headers] of [
	["an untrusted origin", { origin: UNTRUSTED }],
	["a request without an Origin", {}],
] as const) {
	host.it(`${label} still reaches an application route, without CORS headers`, [trustedOriginRoutes([TRUSTED])], function* ({ request }) {
		const response = yield* request("/api/export", { headers, method: "GET" });

		expect(corsResponse(response)).toStrictEqual({ credentials: null, headers: null, methods: null, origin: null, status: 200 });
	});
}

host.it(
	"neither a trusted nor a refused preflight reaches the route's handler",
	[trustedOriginRoutes([TRUSTED])],
	function* ({ handledCalls, request }) {
		yield* request("/api/export", { headers: { ...preflight, origin: TRUSTED }, method: "OPTIONS" });
		yield* request("/api/export", { headers: { ...preflight, origin: UNTRUSTED }, method: "OPTIONS" });

		expect(yield* handledCalls()).toStrictEqual([]);
	},
);

host.it("the host's health route answers a trusted origin with credentialed CORS too", [trustedOriginRoutes([TRUSTED])], function* ({ request }) {
	const response = yield* request("/health", { headers: { origin: TRUSTED }, method: "GET" });

	expect(corsResponse(response)).toMatchObject({ credentials: "true", origin: TRUSTED });
});

host.it(
	"a native client origin calls an application route with bearer CORS and without the browser's cookie",
	[trustedOriginRoutes([TRUSTED], [NATIVE])],
	function* ({ request }) {
		const response = yield* request("/api/cookie", { headers: { cookie: "session=browser", origin: NATIVE }, method: "GET" });

		expect({
			body: response.body,
			credentials: response.headers.get("access-control-allow-credentials"),
			exposed: response.headers.get("access-control-expose-headers"),
			origin: response.headers.get("access-control-allow-origin"),
		}).toStrictEqual({ body: "no cookie", credentials: null, exposed: "set-auth-token", origin: NATIVE });
	},
);
