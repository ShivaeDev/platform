import { Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { ClientModule } from "#client/module.ts";
import { prerenderPages } from "#client/prerender.ts";
import { browserAuth } from "#test/notes/browserAuth.ts";
import { marketingModule } from "#test/notes/marketingModule.tsx";
import { SharePicture } from "#test/website/pages.tsx";
import { websiteVariants } from "#test/website/variants.tsx";

const auth = browserAuth(() => Promise.reject(new Error("A build has no server")), Atom.runtime(Layer.empty));

// What somebody who reads the page's source finds in it, without the tags.
function copyOf(body: string): string {
	return body
		.replace(/<!--.*?-->|<[^>]+>/gu, " ")
		.replace(/\s+/gu, " ")
		.trim();
}

const built = Effect.fnUntraced(function* (modules: readonly ClientModule[]) {
	const pages = yield* prerenderPages(modules, { auth, picture: SharePicture });
	return Object.fromEntries(
		pages.map(({ body, head, path, share }) => [path, { copy: body === undefined ? "the app itself" : copyOf(body), head, share }]),
	);
});

export const websiteBuild = storyKit({
	create: () => Effect.succeed({}),
	name: "a notes website",
	stages: [],
	verbs: () => ({
		theBuild: {
			rendersThePages: () => built([marketingModule, websiteVariants["no marketing page"]]),
			sharesThePages: (site: keyof typeof websiteVariants) => built([websiteVariants[site]]),
			stopsAt: Effect.fnUntraced(function* (site: keyof typeof websiteVariants) {
				const { message } = yield* Effect.flip(built([marketingModule, websiteVariants[site]]));
				return message;
			}),
			writesPagesFor: (site: keyof typeof websiteVariants) => Effect.map(built([websiteVariants[site]]), Object.keys),
		},
	}),
});
