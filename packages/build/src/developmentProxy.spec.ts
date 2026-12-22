import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { development, OUTSIDE_MODULE } from "#test/development.ts";

development.it(
	"Vite forwards each path of the application host with the Host header the browser sent to Vite",
	[],
	function* ({ hostReceives, viteHost }) {
		const host = yield* viteHost();

		yield* outcomes([
			["the app's own path", () => hostReceives("/health?probe=dev"), { host, path: "/health?probe=dev" }],
			["sign-in", () => hostReceives("/api/auth/session"), { host, path: "/api/auth/session" }],
			["RPC", () => hostReceives("/rpc"), { host, path: "/rpc" }],
			["Platform's telemetry", () => hostReceives("/_platform/otlp/v1/traces"), { host, path: "/_platform/otlp/v1/traces" }],
		]);
	},
);

development.it("Vite refuses a module that a plugin resolves to a file outside the application", [], function* ({ answers }) {
	expect(yield* answers(`/@id/${OUTSIDE_MODULE}`)).toStrictEqual({ body: "", status: 404 });
});
