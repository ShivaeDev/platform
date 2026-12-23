import { Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { ClientModule } from "#client/module.ts";
import { prerenderPages } from "#client/prerender.ts";
import { browserAuth } from "#test/notes/browserAuth.ts";
import { marketingModule } from "#test/notes/marketingModule.tsx";
import { websiteVariants } from "#test/website/variants.tsx";

const auth = browserAuth(() => Promise.reject(new Error("A build has no server")), Atom.runtime(Layer.empty));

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

export const websiteBuild = storyKit({
	create: () => Effect.succeed({}),
	name: "a notes website",
	stages: [],
	verbs: () => ({
		theBuild: {
			rendersThePages: (image?: string) => built([marketingModule, websiteVariants["no marketing page"]], image),
			stopsAt: Effect.fnUntraced(function* (site: keyof typeof websiteVariants) {
				const { message } = yield* Effect.flip(built([marketingModule, websiteVariants[site]]));
				return message;
			}),
			stopsAtTheImage: (image: string) =>
				built([marketingModule], image).pipe(
					Effect.flip,
					Effect.map(({ message }) => message),
				),
			writesPagesFor: (site: keyof typeof websiteVariants) => Effect.map(built([websiteVariants[site]]), Object.keys),
		},
	}),
});
