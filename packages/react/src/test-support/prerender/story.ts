import { Effect, Exit } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { ClientModule } from "#client/module.ts";
import { type PrerenderedPage, prerenderPages } from "#client/prerender.ts";
import { auth } from "#test/prerender/auth.ts";
import {
	appModule,
	crashedQueryModule,
	guardedPageModule,
	guardedParentModule,
	loaderPageModule,
	marketingModule,
	paramPageModule,
	readingPageModule,
	throwingPageModule,
} from "#test/prerender/modules.tsx";

interface State {
	image?: string;
	modules: readonly ClientModule[];
	pages: readonly PrerenderedPage[];
}

const APPS = {
	"a blog post page with a path parameter": [marketingModule, paramPageModule],
	"a members page that requires a signed-in viewer": [marketingModule, guardedPageModule],
	"a page that reads the count from the server": [marketingModule, readingPageModule],
	"a perks page under a route that requires a signed-in viewer": [marketingModule, guardedParentModule],
	"a press page that throws while it renders": [marketingModule, throwingPageModule],
	"a pricing page with a loader": [marketingModule, loaderPageModule],
	"a quotes page whose query crashes": [marketingModule, crashedQueryModule],
	"a welcome page, an about page and signed-in app pages": [marketingModule, appModule],
	"no marketing pages": [appModule],
} satisfies Record<string, readonly ClientModule[]>;

function page(state: State, path: string): PrerenderedPage {
	const found = state.pages.find((each) => each.path === path);
	if (found === undefined) {
		throw new Error(`The build rendered no page at ${path}; it rendered ${state.pages.map((each) => each.path).join(", ") || "none"}`);
	}
	return found;
}

// The readout shows what a reader of the raw HTML sees, so the markup's tags and React's boundary comments are dropped.
function text(html: string): string {
	return html
		.replace(/<!--.*?-->/gu, "")
		.replace(/<[^>]+>/gu, " ")
		.replace(/\s+/gu, " ")
		.trim();
}

export const prerenders = storyKit({
	create: () => Effect.succeed<State>({ modules: [], pages: [] }),
	name: "build-time prerender of marketing pages",
	stages: ["app"],
	verbs: (state, story) => ({
		bodyText: (path: string) => Effect.sync(() => text(page(state, path).body)),
		head: (path: string) => Effect.sync(() => page(state, path).head),
		paths: () => Effect.sync(() => state.pages.map((each) => each.path)),
		prerender: () =>
			Effect.gen(function* () {
				story.tell("the build renders the app's marketing pages");
				const exit = yield* Effect.exit(prerenderPages(state.modules, { auth, image: state.image }));
				if (Exit.isSuccess(exit)) {
					state.pages = exit.value;
					return "rendered";
				}
				const failure = exit.cause.reasons.find((reason) => reason._tag === "Fail");
				if (failure === undefined || failure._tag !== "Fail") {
					return yield* Effect.failCause(exit.cause);
				}
				return `refused: ${failure.error.message}`;
			}),
	}),
});

export function appWith(app: keyof typeof APPS) {
	return prerenders.trait("app", `an app with ${app}`, (state) =>
		Effect.sync(() => {
			state.modules = APPS[app];
		}),
	);
}

export function previewImageNamed(image: string) {
	return prerenders.trait("app", `the app names ${image} as its link preview image`, (state) =>
		Effect.sync(() => {
			state.image = image;
		}),
	);
}
