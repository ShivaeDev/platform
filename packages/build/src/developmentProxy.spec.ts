import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { development, INSIDE_MODULE, OUTSIDE_MODULE, publicUrl } from "#test/development.ts";

development.it(
	"Vite forwards each path of the application host with the Host header the browser sent to Vite, but not a page of the application",
	[],
	function* ({ hostReceives, viteAddress, viteHost }) {
		const host = yield* viteHost();

		yield* outcomes([
			["where Vite listens", () => viteAddress(), "127.0.0.1"],
			["the app's own path", () => hostReceives("/health?probe=dev"), { host, path: "/health?probe=dev" }],
			["sign-in", () => hostReceives("/api/auth/session"), { host, path: "/api/auth/session" }],
			["RPC", () => hostReceives("/rpc"), { host, path: "/rpc" }],
			["Platform's telemetry", () => hostReceives("/_platform/otlp/v1/traces"), { host, path: "/_platform/otlp/v1/traces" }],
			["the admin's page", () => hostReceives("/admin/jobs"), "not forwarded: Vite answered HTTP 404"],
		]);
	},
);

development.it(
	"Vite serves a module that the application's plugin resolves to a file inside the application and refuses one that it resolves to a file outside",
	[],
	function* ({ answers }) {
		yield* outcomes([
			["inside", () => answers(`/@id/${INSIDE_MODULE}`), { body: expect.stringContaining("inside the application"), status: 200 }],
			["outside", () => answers(`/@id/${OUTSIDE_MODULE}`), { body: "", status: 404 }],
		]);
	},
);

// 0.0.0.0 stands for the machine's address in its network, which is another one wherever this runs.
development.it(
	"with a PUBLIC_URL in the network Vite listens there and tells the app that address, whatever address the browser claims",
	[publicUrl("http://0.0.0.0:5173")],
	function* ({ hostReceives, viteAddress }) {
		const forwarded = "http://0.0.0.0:5173";
		const claimed = { "x-forwarded-host": "evil.example", "x-forwarded-proto": "https" };

		yield* outcomes([
			["where Vite listens", () => viteAddress(), "0.0.0.0"],
			["a call", () => hostReceives("/rpc"), { forwarded }],
			["a call that claims another address", () => hostReceives("/rpc", claimed), { forwarded }],
		]);
	},
);
