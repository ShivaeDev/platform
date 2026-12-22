import { DateTime, Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notesRequests } from "#modules/notes/test-support/requests.ts";
import { startHost, startMailingWorker } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { signedInVisitor } from "#test-support/signedInVisitor.ts";

export const app = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const sourceApi = yield* fakeHttpService({
			routes: { post: { path: "/posts/:id", reply: () => ({ body: { title: "A note from outside" } }) } },
		});
		yield* routeOutbound({ "jsonplaceholder.typicode.com": sourceApi.url });
		const mail = yield* inbox();
		const host = yield* startHost();
		const visitor = yield* notesRequests(yield* httpVisitor(host.baseUrl));
		return { host, mail, people: new Map([["visitor", visitor]]), sourceApi };
	},
	inspect: ({ host, people }) => ({ baseUrl: host.baseUrl, people: [...people.keys()] }),
	layer: postgres,
	name: "app",
	runIf: testDatabase,
	stages: ["accounts", "source"],
	verbs: ({ mail, people, sourceApi }, story) => {
		sourceApi.narrate(story.tell);
		return {
			emailsTo: (name: string) =>
				Effect.map(mail.emails(), (emails) => emails.filter(({ to }) => to === `${name}@app.test`).map(({ subject, text }) => ({ subject, text }))),
			notesOf: (name: string) => {
				const requests = people.get(name);
				if (requests === undefined) {
					throw new Error(`Give the story signedIn("${name}")`);
				}
				return requests(name, story.tell);
			},
			sourceRequests: () => Effect.sync(() => sourceApi.requests.map(({ method, path }) => `${method} ${path}`)),
			workerFinishesJobs: Effect.fn("NotesStory.workerFinishesJobs")(function* () {
				story.tell("the worker starts and finishes every job that waits");
				const worker = yield* startMailingWorker();
				yield* worker.finishesJobs();
			}),
		};
	},
});

export function signedIn(name: string) {
	return app.trait("accounts", `${name} is signed in`, function* ({ host, people }) {
		people.set(name, yield* notesRequests(yield* signedInVisitor(host, name)));
	});
}

export function sourceNoteMissing() {
	return app.trait("source", "the source API answers Not Found with a body that looks like a note", function* ({ sourceApi }) {
		yield* sourceApi.scriptFault("post", {
			kind: "status",
			reply: { body: { title: "This error body must not become a note" }, status: HttpStatus.fromLiteral("NotFound") },
		});
	});
}
