import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import type { Window } from "happy-dom";
import { vi } from "vitest";
import { withLive } from "@shivaedev/test/withLive.ts";
import { domNavigate } from "#server/adapters/domNavigate.ts";
import { freshDomWindow } from "#server/adapters/freshDomWindow.ts";
import { showComputer } from "#server/adapters/showComputer.ts";
import { routeOutbound } from "#server/routeOutbound.ts";
import { storyKit } from "#server/storyKit.ts";
import { domHost } from "#test/domHost.ts";

declare const window: Window;

const STOPPED_PAGE = "https://stopped.test/page";

function within(done: string, work: Effect.Effect<void>) {
	return withLive(work.pipe(Effect.as(done), Effect.timeoutOrElse({ duration: "1 second", orElse: () => Effect.succeed("still running") })));
}

export const assetDocument = storyKit({
	clock: "test",
	*create() {
		const errors = yield* Effect.acquireRelease(
			Effect.sync(() => vi.spyOn(window.console, "error")),
			(recording) => Effect.sync(() => recording.mockRestore()),
		);
		const requests: string[] = [];
		const held = Promise.withResolvers<void>();
		yield* Effect.addFinalizer(() => Effect.sync(() => held.resolve()));
		const url = yield* domHost(async (request, response) => {
			requests.push(`${request.method} ${request.url}`);
			if (request.url === "/held") {
				await held.promise;
			}
			response.writeHead(HttpStatus.fromLiteral("OK"), { "content-type": "text/html" }).end(`<!doctype html>
<html><head>
<link rel="stylesheet" href="https://assets.test/site.css">
<script type="module" src="https://assets.test/site.js"></script>
</head><body><h1>Page with external assets</h1></body></html>`);
		});
		const stoppedUrl = yield* Effect.scoped(domHost(() => undefined));
		yield* routeOutbound({ "assets.test": url, "provider.test": url, "stopped.test": stoppedUrl });
		return { errors, requests };
	},
	name: "asset document",
	stages: [],
	verbs: ({ errors, requests }, story) => ({
		address: () => Effect.sync(() => window.location.href),
		documentWork: () =>
			within(
				"idle",
				Effect.promise(() => window.happyDOM.waitUntilComplete()),
			),
		heading: () => Effect.sync(() => document.querySelector("h1")?.textContent ?? "no heading"),
		hostRefusesRequest: () => {
			story.tell("send a document request to a host that has stopped and wait for its refusal");
			return Effect.promise(() => window.fetch(STOPPED_PAGE).then(String, () => "refused"));
		},
		leavesDraft: () =>
			Effect.promise(async () => {
				story.tell("sign in with a cookie, save a draft and open a tab");
				await window.cookieStore.set("session", "ada");
				window.localStorage.setItem("draft", "Bread");
				window.sessionStorage.setItem("tab", "list");
			}),
		leavesRequestRunning: () =>
			Effect.sync(() => {
				story.tell("start a document request that the host holds until the story ends");
				window.fetch("https://provider.test/held").catch(() => undefined);
			}),
		loadsPage: () => {
			story.tell("navigate to the page with an external stylesheet and module script and wait for its document tasks");
			return Effect.andThen(
				domNavigate("https://provider.test/page"),
				Effect.promise(() => window.happyDOM.waitUntilComplete()),
			);
		},
		loggedErrors: () => Effect.sync(() => errors.mock.calls.flat().map(String)),
		nextDocument: () => {
			story.tell("give the window the fresh document the next story starts on, while a late request reaches a host that has stopped");
			return within(
				"fresh",
				Effect.promise(() => {
					const fresh = freshDomWindow();
					window.fetch(STOPPED_PAGE).catch(() => undefined);
					return fresh;
				}),
			);
		},
		receivedRequests: () => Effect.sync(() => [...requests]),
		sitsAtComputer: () =>
			Effect.sync(() => {
				story.tell("make the window as large as a computer's");
				showComputer();
			}),
		stored: () =>
			Effect.sync(() => ({
				cookies: document.cookie,
				draft: window.localStorage.getItem("draft"),
				tab: window.sessionStorage.getItem("tab"),
			})),
		windowSize: () => Effect.sync(() => `${window.innerWidth}x${window.innerHeight}`),
	}),
});
