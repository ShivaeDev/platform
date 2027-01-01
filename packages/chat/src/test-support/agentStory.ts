import { Effect, Exit, Layer, Scope } from "effect";
import { FetchHttpClient } from "effect/http";
import { AtomRegistry } from "effect/reactivity";
import { TestClock } from "effect/testing";
import { BrowserHost } from "effect/ui/html";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { adaPage } from "#test/agent/adaPage.ts";
import { scriptedAda } from "#test/agent/scriptedAda.ts";
import { type Round, servedAda } from "#test/agent/servedAda.ts";
import { Pace } from "#test/agent/tools.ts";
import { personVerbs } from "#test/personVerbs.ts";

// A page on which somebody talks to Ada. Her server says what the story lets it say, unless a trait puts another one there.
const story = storyKit({
	*create() {
		const drawn = { notes: 0, page: 0 };
		const root = document.body.appendChild(document.createElement("div"));
		const script = scriptedAda();
		const server = { along: script.along, asked: (): readonly string[] => [], fetch: script.fetch };
		const Page = adaPage(drawn);
		const outside = yield* Scope.Scope;
		const open = Effect.gen(function* () {
			const page = yield* Scope.fork(outside);
			const Services = Layer.mergeAll(
				AtomRegistry.layer,
				Layer.succeed(Pace, 1),
				Layer.succeed(FetchHttpClient.Fetch, (input, init) => server.fetch(input, init)),
			);
			yield* Layer.buildWithScope(BrowserHost.mount(Page, {}, root).pipe(Layer.provide(Services)), page);
			yield* painted;
			return page;
		});
		return { drawn, open, page: { now: yield* open }, root, script, server };
	},
	inspect: ({ root }) => pageState(root),
	name: "page with an agent",
	stages: ["server"],
	verbs: ({ drawn, open, page, root, script, server }, { tell }) => {
		const { screen, ...person } = personVerbs(
			() => root,
			tell,
			() => root.querySelector("output")?.textContent === "Ada works",
		);
		return {
			...person,
			...script.verbs,
			along: () => server.along(),
			answers: () => Effect.andThen(screen.settle(), painted),
			askedModel: () => server.asked(),
			drawn: () => ({ ...drawn }),
			// What a link adds about its site, where no sign in the words can turn it around.
			linkSites: () => [...root.querySelectorAll(".chat-text a bdi")].map(({ textContent }) => textContent),
			links: () => [...root.querySelectorAll(".chat-text a")].map(({ textContent }) => textContent),
			loads: () => root.querySelectorAll(".chat-text :is(img, script, iframe)").length > 0,
			signsOutForTheNext: () =>
				Effect.gen(function* () {
					tell("the person signs out, and somebody else signs in");
					yield* Scope.close(page.now, Exit.void);
					page.now = yield* open;
				}),
			speakers: () => [...root.querySelectorAll(".chat-messages > li > .kit-hidden")].map(({ textContent }) => textContent),
			text: screen.text,
			timePasses: (time: "15 seconds" | "2 minutes") => Effect.andThen(TestClock.adjust(time), painted),
		};
	},
});

function modelSays(...rounds: readonly Round[]) {
	return story.trait("server", "a model behind Effect's own agent", ({ server }) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const { along, asked, dispose, fetch } = servedAda(rounds);
				Object.assign(server, { along: () => along, asked: () => asked, fetch });
				return dispose;
			}),
			(dispose) => Effect.promise(dispose),
		),
	);
}

function refuses(status: number, body: string) {
	return story.trait("server", `refuses with ${status}`, ({ server }) =>
		Effect.sync(() => {
			server.fetch = () => Promise.resolve(new Response(body, { headers: { "content-type": "application/json" }, status }));
		}),
	);
}

export const agentStory = { it: story.it, modelSays, refuses };
