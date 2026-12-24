import { Effect, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { domNavigate } from "#server/adapters/domNavigate.ts";
import { seedCookies } from "#server/adapters/seedCookies.ts";
import { domFetch } from "#server/domFetch.ts";
import { routeOutbound } from "#server/routeOutbound.ts";
import { storyKit } from "#server/storyKit.ts";
import { domHost } from "#test/domHost.ts";

const NAVIGATION = ["accept", "sec-fetch-dest", "sec-fetch-mode"] as const;
let navigation: readonly unknown[] = [];

const host = domHost(async (request, response) => {
	const url = new URL(request.url ?? "/", "https://provider.test");
	if (url.pathname === "/redirect") {
		response
			.writeHead(HttpStatus.fromLiteral("Found"), {
				location: "/echo",
				"set-cookie": ["first=one; Path=/; HttpOnly", "second=two; Path=/; HttpOnly"],
			})
			.end();
		return;
	}
	if (url.pathname === "/to-page") {
		response.writeHead(HttpStatus.fromLiteral("Found"), { location: "/page" }).end();
		return;
	}
	if (url.pathname === "/page") {
		navigation = NAVIGATION.map((name) => request.headers[name]);
		response.setHeader("content-type", "text/html");
		response.end("<h1>Routed document</h1>");
		return;
	}
	const body: Buffer[] = [];
	for await (const chunk of request) {
		body.push(Buffer.from(chunk));
	}
	response.setHeader("content-type", "application/json");
	response.end(
		JSON.stringify({
			body: Buffer.concat(body).toString(),
			cookie: request.headers.cookie,
			header: request.headers["x-story"],
			method: request.method,
			path: request.url,
		}),
	);
});

const Echo = Schema.Struct({ cookie: Schema.optional(Schema.String), method: Schema.String, path: Schema.String });

export const documentApp = storyKit({
	clock: "test",
	*create() {
		if (window.fetch === globalThis.fetch) {
			throw new Error("Document stories need the test-story DOM environment with separate window.fetch and host fetch.");
		}
		const baseUrl = yield* host;
		yield* routeOutbound({ "provider.test": baseUrl });
		return { baseUrl, fetch: yield* domFetch(baseUrl) };
	},
	name: "document",
	stages: ["page"],
	verbs: ({ fetch }, story) => {
		const redirected: { echo: unknown; setCookie: string | null; url: string } = { echo: undefined, setCookie: null, url: "" };
		const page = { body: "" };
		return {
			documentCookies: () => Effect.sync(() => document.cookie),
			echo: () => Effect.sync(() => redirected.echo),
			exposedSetCookie: () => Effect.sync(() => redirected.setCookie ?? "none"),
			finalUrl: () => Effect.sync(() => redirected.url),
			heading: () => Effect.sync(() => document.querySelector("h1")?.textContent ?? "no heading"),
			hostSawCookies: () => Effect.promise(async () => Schema.decodeUnknownSync(Echo)(await (await fetch("/echo")).json()).cookie ?? "no cookies"),
			loadsPage: () =>
				Effect.flatMap(domNavigate("https://provider.test/to-page"), (response) =>
					Effect.promise(async () => {
						page.body = await response.text();
					}),
				),
			location: () => Effect.sync(() => window.location.href),
			navigation: () => Effect.sync(() => navigation),
			pageBody: () => Effect.sync(() => page.body),
			postsThroughRedirect: (body: string) =>
				Effect.promise(async () => {
					const response = await fetch(
						new Request("https://provider.test/redirect", {
							body,
							credentials: "include",
							headers: new Headers({ "x-story": "retained" }),
							method: "POST",
						}),
					);
					redirected.url = response.url;
					redirected.setCookie = response.headers.get("set-cookie");
					redirected.echo = await response.json();
				}),
			seedsSession: () => {
				story.tell("seed a secure HttpOnly session precondition");
				return seedCookies([
					{ httpOnly: true, name: "session", path: "/", secure: true, value: "minted-session" },
					{ name: "theme", path: "/", secure: true, value: "dark" },
				]);
			},
			storesPreference: () => Effect.promise(() => window.cookieStore.set("preference", "compact")),
		};
	},
});
