import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { visitor, visitorApp } from "#test/visitorApp.ts";

visitorApp.it(
	"each visitor reaches the app through its own edge, with the addresses that its headers forge",
	[
		visitor("ada", {
			edge: { forwardedHops: ["203.0.113.9"] },
			headers: { origin: "https://foreign.example", "x-forwarded-for": "198.51.100.7", "x-real-ip": "192.0.2.4" },
		}),
		visitor("bob", { edge: { headers: { "x-forwarded-for": "192.0.2.1", "x-real-ip": "192.0.2.2" } } }),
	],
	function* ({ as }) {
		yield* outcomes([
			["ada", () => as("ada").asks(), { forwardedFor: "198.51.100.7, 203.0.113.9", origin: "https://foreign.example", realIp: "192.0.2.4" }],
			["bob", () => as("bob").asks(), { forwardedFor: "192.0.2.1", realIp: "192.0.2.2" }],
		]);
	},
);

visitorApp.it(
	"the app sees the visitor's request at its public address, or at its local one, with an Origin on every write, also after a page replaced the global fetch",
	[visitor("ada"), visitor("bob", {})],
	function* ({ as, pageReplacesFetch }) {
		yield* pageReplacesFetch();

		const local = yield* as("bob").asks("/notes", { method: "DELETE" });
		expect(local).toMatchObject({ host: local.forwardedHost, origin: `http://${local.forwardedHost}`, scheme: "http" });

		yield* outcomes([
			[
				"a write",
				() => as("ada").asks("/notes?draft=yes", { body: "my note", method: "POST" }),
				{
					body: "my note",
					forwardedHost: "app.example",
					host: "app.example",
					method: "POST",
					origin: "https://app.example",
					path: "/notes?draft=yes",
					scheme: "https",
				},
			],
			["a read", () => as("ada").asks(), { host: "app.example", origin: "" }],
			[
				"a write with its own Origin",
				() => as("ada").asks("/notes", { headers: { Origin: "https://other.example" }, method: "POST" }),
				{ origin: "https://other.example" },
			],
		]);
	},
);

visitorApp.it(
	"follows its host to a new port and keeps its cookies",
	[visitor("ada"), visitor("bob", {})],
	function* ({ as, hostRestartsOnAnotherPort }) {
		yield* as("ada").receivesCookies(["session=ada; Path=/"]);
		yield* as("bob").receivesCookies(["session=bob; Path=/"]);

		yield* hostRestartsOnAnotherPort();

		const bob = yield* as("bob").asks("/notes", { method: "POST" });
		yield* outcomes([
			[
				"ada, at a public address",
				() => as("ada").asks("/notes", { method: "POST" }),
				{ cookies: "session=ada", origin: "https://app.example", served: "restart" },
			],
			["bob, at the local address", bob, { cookies: "session=bob", origin: `http://${bob.host}`, served: "restart" }],
		]);
	},
);
