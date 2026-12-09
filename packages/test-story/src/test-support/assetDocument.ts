import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import type { Window } from "happy-dom";
import { vi } from "vitest";
import { withLive } from "@shivaedev/test/withLive.ts";
import { domNavigate } from "#server/adapters/domNavigate.ts";
import { routeOutbound } from "#server/routeOutbound.ts";
import { storyKit } from "#server/storyKit.ts";
import { domHost } from "#test/domHost.ts";

declare const window: Window;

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
		yield* routeOutbound({ "assets.test": url, "provider.test": url });
		return { errors, requests };
	},
	name: "asset document",
	stages: [],
	verbs: ({ errors, requests }, story) => ({
		address: () => Effect.sync(() => window.location.href),
		documentWork: () =>
			withLive(
				Effect.promise(() => window.happyDOM.waitUntilComplete()).pipe(
					Effect.as("idle"),
					Effect.timeoutOrElse({ duration: "1 second", orElse: () => Effect.succeed("still running") }),
				),
			),
		heading: () => Effect.sync(() => document.querySelector("h1")?.textContent ?? "no heading"),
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
		receivedRequests: () => Effect.sync(() => [...requests]),
	}),
});
