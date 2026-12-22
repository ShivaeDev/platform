import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { ClientModule } from "#client/module.ts";
import { prerenderPages } from "#client/prerender.ts";
import { marketingModule } from "#test/notes/marketingModule.tsx";
import { websites } from "#test/website/websites.tsx";

const auth = { signOut: Atom.make(AsyncResult.initial<unknown, unknown>()) };

// What somebody who reads the page's source finds in it, without the tags.
function copyOf(body: string): string {
	return body
		.replace(/<!--.*?-->|<[^>]+>/gu, " ")
		.replace(/\s+/gu, " ")
		.trim();
}

const built = Effect.fnUntraced(function* (modules: readonly ClientModule[], image?: string) {
	const pages = yield* prerenderPages(modules, { auth, image });
	return Object.fromEntries(pages.map(({ body, head, path }) => [path, { copy: copyOf(body), head }]));
});

export const website = storyKit({
	create: () => Effect.succeed({}),
	name: "a notes website",
	stages: [],
	verbs: () => ({
		theBuild: {
			rendersThePages: (image?: string) => built([marketingModule, websites["no marketing page"]], image),
			stopsAt: Effect.fnUntraced(function* (site: keyof typeof websites) {
				const { message } = yield* Effect.flip(built([marketingModule, websites[site]]));
				return message;
			}),
			stopsAtTheImage: (image: string) =>
				built([marketingModule], image).pipe(
					Effect.flip,
					Effect.map(({ message }) => message),
				),
			writesPagesFor: (site: keyof typeof websites) => Effect.map(built([websites[site]]), Object.keys),
		},
	}),
});
