import { inspect } from "node:util";
import { Cause, Effect, Layer } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import { seedCookies } from "@shivaedev/test-story/server/adapters/seedCookies.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { browserTracing } from "#client/adapters/browserTracing.ts";
import { nameForStory } from "#test/nameForStory.ts";
import { Notes } from "#test/native-page/Notes.tsx";
import { CREDENTIAL, openHost } from "#test/native-page/openHost.ts";
import { type PageAnswer, visit } from "#test/native-page/visit.ts";
import { registerLayer } from "#test/registerLayer.ts";
import { Screen } from "#test/Screen.ts";

interface State {
	readonly answers: Promise<PageAnswer>[];
	host?: Effect.Success<ReturnType<typeof openHost>>;
	readonly registry: AtomRegistry.AtomRegistry;
	readonly screen: Screen;
	view?: Rendered;
}

function opened({ host, view }: State) {
	if (host === undefined || view === undefined) {
		throw new Error("No page is open; give the story an opened trait");
	}
	return { container: view.container, host };
}

export const nativePage = storyKit({
	clock: "test",
	*create() {
		const registry = yield* Effect.acquireRelease(
			Effect.sync(() => AtomRegistry.make()),
			(current) => Effect.sync(() => current.dispose()),
		);
		const state: State = { answers: [], registry, screen: new Screen(() => undefined) };
		return state;
	},
	inspect: ({ host, screen }) => ({ ...screen.inspect(), logs: host?.recorder.logs, spans: host?.collector.spans.map(({ name }) => name) }),
	name: "a page and its host",
	stages: ["screen"],
	verbs: (state, story) => {
		state.screen.tell = story.tell;
		return {
			// The host runs in this process, so its own export to the collector goes through the page's fetch too.
			answers: () =>
				Effect.promise(() => Promise.all(state.answers)).pipe(Effect.map((answers) => answers.filter(({ path }) => path.startsWith("/_platform/")))),
			closes: () => state.screen.act("the page closes its registry", () => state.registry.dispose()),
			collectedSpans: () =>
				Effect.sync(() =>
					opened(state)
						.host.collector.spans.map(({ name }) => name)
						.filter((name) => name === "note saved"),
				),
			credentialMentions: () =>
				Effect.sync(() => {
					const { collector, recorder } = opened(state).host;
					const logs = recorder.logs.map(({ annotations, cause, message }) => inspect([annotations, message, Cause.pretty(cause)], { depth: 10 }));
					const exports = collector.requests.map(({ body }) => body.toString());
					return [...logs, ...exports].filter((text) => text.includes(CREDENTIAL));
				}),
			fails: (message: string) =>
				state.screen.act(`the page fails with ${message}`, () =>
					window.dispatchEvent(new ErrorEvent("error", { error: new Error(message), message })),
				),
			hides: () => state.screen.act("the page is hidden", () => window.dispatchEvent(new Event("pagehide"))),
			hostUrl: () => Effect.sync(() => opened(state).host.url),
			inviteLink: () => Effect.sync(() => opened(state).container.querySelector("a")?.href),
			loggedErrors: () =>
				Effect.sync(() =>
					opened(state)
						.host.recorder.logs.filter(({ annotations }) => annotations["browser.kind"] !== undefined)
						.map(({ cause }) => Cause.prettyErrors(cause).map(({ message }) => message)),
				),
			presented: () => Effect.sync(() => opened(state).host.presented),
			reportedBy: () =>
				Effect.sync(() =>
					opened(state)
						.host.recorder.logs.filter(({ annotations }) => annotations["browser.kind"] !== undefined)
						.map(({ annotations }) => annotations["user.id"]),
				),
			savedSpanArrives: () => opened(state).host.collector.untilSpan(({ name }) => name === "note saved", { name: "the page's span" }),
			saves: () => state.screen.driver(opened(state).container).click({ name: "Save", role: "button" }),
		};
	},
});

const BROKEN_LAYERS = {
	"fails to build": Layer.effectDiscard(Effect.die(new Error("The app's storage is locked"))),
	"never finishes building": Layer.effectDiscard(Effect.never),
};

interface NativePage {
	readonly declared: readonly string[];
	readonly hostNamed?: "before it makes its tracer" | "after it makes its tracer";
	readonly requireSession?: boolean;
	readonly stored?: "alice's credential";
}

export function nativePageOpened(
	pageOrigin: string,
	{ declared, hostNamed = "after it makes its tracer", requireSession = false, stored }: NativePage,
) {
	const admits = `${requireSession ? "requires a session for error reports and " : ""}declares ${declared.join(" and ")}`;
	return nativePage.trait(
		"screen",
		`a page from ${pageOrigin} that stores ${stored ?? "no credential"} names its host ${hostNamed}, and the host ${admits}`,
		function* (state) {
			const host = yield* openHost(declared, requireSession);
			state.host = host;
			yield* visit(state.answers, `${pageOrigin}/`);
			const named = { bearerToken: Effect.succeed(stored === undefined ? null : CREDENTIAL), origin: host.url };
			if (hostNamed === "before it makes its tracer") {
				yield* nameForStory(named);
				yield* registerLayer(browserTracing());
			} else {
				yield* registerLayer(browserTracing());
				yield* nameForStory(named);
			}
			state.view = yield* state.screen.open(<Notes registry={state.registry} />);
		},
	);
}

export function brokenPageOpened(from: "the host" | "an app bundle", layer: keyof typeof BROKEN_LAYERS) {
	return nativePage.trait("screen", `a page from ${from} whose global layer ${layer}, on a host that admits it`, function* (state) {
		const host = yield* openHost(["https://localhost"]);
		state.host = host;
		yield* visit(state.answers, from === "the host" ? `${host.url}/notes` : "https://localhost/");
		if (from === "an app bundle") {
			yield* nameForStory({ bearerToken: Effect.succeed(CREDENTIAL), origin: host.url });
		}
		yield* registerLayer(BROKEN_LAYERS[layer]);
		state.view = yield* state.screen.open(<Notes registry={state.registry} />);
	});
}

export const hostPageOpened = nativePage.trait("screen", "a page the host served names no host", function* (state) {
	const host = yield* openHost([]);
	state.host = host;
	yield* visit(state.answers, `${host.url}/notes`);
	yield* registerLayer(browserTracing());
	state.view = yield* state.screen.open(<Notes registry={state.registry} />);
});

export function signedInHostPageOpened(names: "no host" | "that host with no credential" | "that host with a stored credential") {
	return nativePage.trait(
		"screen",
		`a page the host served holds alice's session cookie and names ${names}, and the host requires a session for error reports`,
		function* (state) {
			const host = yield* openHost([], true);
			state.host = host;
			yield* visit(state.answers, `${host.url}/notes`);
			yield* seedCookies([{ name: "session", path: "/", value: "alice-browser-session" }]);
			if (names !== "no host") {
				const credential = names === "that host with a stored credential" ? CREDENTIAL : null;
				yield* nameForStory({ bearerToken: Effect.succeed(credential), origin: host.url });
			}
			state.view = yield* state.screen.open(<Notes registry={state.registry} />);
		},
	);
}
