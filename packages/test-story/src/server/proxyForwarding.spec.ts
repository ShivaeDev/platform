import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { attempt } from "#test/attempt.ts";
import { proxyHost } from "#test/proxyHost.ts";

proxyHost.it(
	"passes the request to the host and the answer to the client, with the story's headers over the client's",
	[],
	function* ({ answer, cookies, header, hostSaw, sends, startsProxy }) {
		yield* startsProxy({
			headers: { host: "private.internal", "x-forwarded-host": "public.example:8443", "x-forwarded-proto": "https", "x-real-ip": "203.0.113.9" },
		});

		yield* sends("/notes?source=story", {
			body: "a note sent through the proxy",
			headers: { "content-type": "text/plain", "x-forwarded-host": "forged.example", "x-forwarded-proto": "http", "x-story": "retained" },
			method: "POST",
		});

		yield* outcomes([
			[
				"what the host saw",
				() => hostSaw(),
				{
					body: "a note sent through the proxy",
					headers: {
						"content-type": "text/plain",
						host: "private.internal",
						"x-forwarded-for": "127.0.0.1",
						"x-forwarded-host": "public.example:8443",
						"x-forwarded-proto": "https",
						"x-real-ip": "203.0.113.9",
						"x-story": "retained",
					},
					method: "POST",
					path: "/notes?source=story",
				},
			],
			["the answer", () => answer(), "HTTP 201 with a body"],
			["every cookie", () => cookies(), ["first=one", "second=two"]],
			["the host's header", () => header("x-host"), "reached"],
		]);
	},
);

for (const [what, options, chain] of [
	["the caller", {}, "198.51.100.10, 192.0.2.1, 127.0.0.1"],
	["the story's hops", { forwardedHops: ["visitor", "edge"] }, "198.51.100.10, 192.0.2.1, visitor, edge"],
] as const) {
	proxyHost.it(`adds ${what} to the client's forwarding chain`, [], function* ({ forwardedFor, sends, startsProxy }) {
		yield* startsProxy(options);

		yield* sends("/echo", { headers: { "x-forwarded-for": "198.51.100.10, 192.0.2.1" } });

		expect(yield* forwardedFor()).toBe(chain);
	});
}

proxyHost.it(
	"connects from the local address the story asks for, or says that the machine lacks it",
	[],
	function* ({ hostSawCallerAt, sends, startsProxy }) {
		expect(yield* attempt(startsProxy({ localAddress: "192.0.2.123" }))).toBe(
			"failed with Cannot acquire forwarding proxy with local address 192.0.2.123",
		);

		yield* startsProxy({ localAddress: "::1" });
		yield* sends("/echo");

		expect(yield* hostSawCallerAt()).toBe("::1");
	},
);

proxyHost.it(
	"answers with a bad gateway when the host stops, and stops when its scope closes",
	[],
	function* ({ closesProxy, reaches, startsProxy, stopsHost }) {
		yield* startsProxy();
		yield* stopsHost();
		expect(yield* reaches("127.0.0.1")).toBe("HTTP 502");

		yield* closesProxy();

		expect(yield* reaches("127.0.0.1")).toBe("connection refused");
	},
);
