import { expect } from "vitest";
import { corsResponse } from "#test/app-host/siblingOrigins.ts";
import { host } from "#test/app-host/story.ts";
import { trustedOriginRoutes } from "#test/app-host/trustedOriginRoutes.ts";

const TRUSTED = "https://app.example.com";
const preflight = { "access-control-request-headers": "content-type", "access-control-request-method": "POST" };

host.it(
	"a trusted origin's preflight on an opted-in route is answered with its exact origin and credentials",
	[trustedOriginRoutes([TRUSTED])],
	function* ({ request }) {
		const response = yield* request("/api/export", { headers: { ...preflight, origin: TRUSTED }, method: "OPTIONS" });

		expect(corsResponse(response)).toStrictEqual({
			credentials: "true",
			headers: "Content-Type",
			methods: "GET, POST",
			origin: TRUSTED,
			status: 204,
		});
	},
);

host.it(
	"a trusted origin's request on an opted-in route reaches the handler with credentialed CORS",
	[trustedOriginRoutes([TRUSTED])],
	function* ({ request }) {
		const response = yield* request("/api/export", { headers: { origin: TRUSTED }, method: "GET" });

		expect(corsResponse(response)).toMatchObject({ credentials: "true", origin: TRUSTED, status: 200 });
		expect(response.body).toBe("export");
	},
);

host.it("an untrusted origin's preflight on an opted-in route is refused", [trustedOriginRoutes([TRUSTED])], function* ({ request }) {
	const response = yield* request("/api/export", { headers: { ...preflight, origin: "https://elsewhere.example" }, method: "OPTIONS" });

	expect(corsResponse(response)).toStrictEqual({ credentials: null, headers: null, methods: null, origin: null, status: 403 });
});

for (const [label, headers] of [
	["an untrusted origin", { origin: "https://elsewhere.example" }],
	["a request without an Origin", {}],
] as const) {
	host.it(`${label} still reaches an opted-in route, without CORS headers`, [trustedOriginRoutes([TRUSTED])], function* ({ request }) {
		const response = yield* request("/api/export", { headers, method: "GET" });

		expect(corsResponse(response)).toStrictEqual({ credentials: null, headers: null, methods: null, origin: null, status: 200 });
	});
}

host.it(
	"neither a trusted nor a refused preflight reaches the route's handler",
	[trustedOriginRoutes([TRUSTED])],
	function* ({ handledCalls, request }) {
		yield* request("/api/export", { headers: { ...preflight, origin: TRUSTED }, method: "OPTIONS" });
		yield* request("/api/export", { headers: { ...preflight, origin: "https://elsewhere.example" }, method: "OPTIONS" });

		expect(yield* handledCalls()).toStrictEqual([]);
	},
);

host.it("a route that does not opt in gives a trusted origin no CORS headers", [trustedOriginRoutes([TRUSTED])], function* ({ request }) {
	const response = yield* request("/api/plain", { headers: { origin: TRUSTED }, method: "GET" });

	expect(corsResponse(response)).toStrictEqual({ credentials: null, headers: null, methods: null, origin: null, status: 200 });
});
