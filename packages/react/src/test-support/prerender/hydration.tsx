import { RegistryContext } from "@effect/atom-react";
import { createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { Effect, Result } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { prerenderedDocument } from "@shivaedev/build/prerenderedDocuments.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { inServerRender } from "@shivaedev/test-story/server/domDocument.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { watchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { clientApp } from "#client/app.ts";
import { prerenderPages } from "#client/prerender.ts";
import { auth } from "#test/prerender/auth.ts";
import { HydrateHost, type SessionAnswer } from "#test/prerender/HydrateHost.tsx";
import { appModule, marketingModule } from "#test/prerender/modules.tsx";
import { RememberedHost } from "#test/prerender/RememberedHost.tsx";
import { providerSession, type RememberedClient, rememberedClient } from "#test/remembered-session/client.ts";
import { sessionBackendProtocol } from "#test/session-app/backend.ts";
import { workspaceShellModule } from "#test/session-app/modules.tsx";
import { Notices } from "#test/session-app/screens.tsx";

interface State {
	readonly check: SessionAnswer;
	readonly client: RememberedClient;
	container?: HTMLElement;
	readonly frames: string[];
	history?: RouterHistory;
	readonly problems: string[];
	remembered: boolean;
	root?: Root;
	serverHeading?: Element | null;
	shellFails: boolean;
}

const SHELL =
	'<!doctype html><html><head><title>Example</title><meta content="An example app." name="description"></head><body><div id="root"></div></body></html>';

const HOUR = 3_600_000;

function opened(state: State) {
	if (state.container === undefined || state.history === undefined) {
		throw new Error("No prerendered page has been hydrated; give the story a hydrated trait");
	}
	return { container: state.container, history: state.history };
}

function acted(line: string, tell: (line: string) => void, run: () => void) {
	tell(line);
	return Effect.promise(() =>
		reactAct(async () => {
			run();
			await new Promise<void>((resolve) => {
				queueMicrotask(resolve);
			});
		}),
	);
}

// What the visitor could see at a moment the browser paints: each page heading on screen, or a blank page.
function screen(container: HTMLElement): string {
	const headings = [...container.querySelectorAll("h1")].map((heading) => heading.textContent);
	if (headings.length > 0) {
		return headings.join(" and ");
	}
	return container.textContent === "" ? "a blank page" : `no heading: ${container.textContent}`;
}

export const hydrations = storyKit({
	clock: "test",
	*create() {
		const client = rememberedClient(yield* watchedClock);
		const head = document.head.innerHTML;
		yield* Effect.addFinalizer(() =>
			Effect.sync(() => {
				globalThis.localStorage.clear();
				document.head.innerHTML = head;
			}),
		);
		const state: State = { check: { answer: () => undefined }, client, frames: [], problems: [], remembered: false, shellFails: false };
		return state;
	},
	name: "a prerendered marketing page hydrating in the browser",
	stages: ["device", "page"],
	verbs: (state, story) => ({
		alert: () => Effect.sync(() => opened(state).container.querySelector('[role="alert"]')?.textContent ?? "no alert"),
		alertAppears: () =>
			screenDriver({ act: reactAct, root: opened(state).container, tell: story.tell })
				.find({ name: /./u, role: "alert" })
				.pipe(Effect.asVoid),
		checkAnswers: (viewer: "alice" | "signed out") =>
			acted(`the session check answers ${viewer}`, story.tell, () => {
				if (state.remembered) {
					state.client.answer(viewer === "alice" ? providerSession("alice", [], 2 * HOUR) : null);
				} else {
					state.check.answer(viewer === "alice" ? { user: { id: "alice", permissions: [] } } : null);
				}
			}),
		description: () => Effect.sync(() => document.head.querySelector('meta[name="description"]')?.getAttribute("content") ?? "no description"),
		follow: (name: string) =>
			acted(`the visitor follows the ${name} link`, story.tell, () => {
				const link = [...opened(state).container.querySelectorAll("a")].find((each) => each.textContent === name);
				if (link === undefined) {
					throw new Error(`No link named ${name} on the page`);
				}
				link.click();
			}),
		frames: () => Effect.sync(() => state.frames.filter((frame, index) => frame !== state.frames[index - 1])),
		heading: () => Effect.sync(() => opened(state).container.querySelector("h1")?.textContent ?? "no heading"),
		headingAppears: (name: string) =>
			screenDriver({ act: reactAct, root: opened(state).container, tell: story.tell })
				.find({ name, role: "heading" })
				.pipe(Effect.asVoid),
		// Each recoverable hydration error and console error React reported, which a mismatch between server and browser markup produces.
		hydrationProblems: () => Effect.sync(() => [...state.problems]),
		keptServerMarkup: () =>
			Effect.sync(
				() =>
					state.serverHeading !== null && state.serverHeading !== undefined && opened(state).container.querySelector("h1") === state.serverHeading,
			),
		path: () => Effect.sync(() => opened(state).history.location.pathname),
		status: () => Effect.sync(() => opened(state).container.querySelector('[role="status"]')?.textContent ?? "no status"),
		title: () => Effect.sync(() => document.title),
	}),
});

function inNodeLikeTheBuild<A, E>(effect: Effect.Effect<A, E>) {
	const descriptor = Object.getOwnPropertyDescriptor(globalThis, "document");
	return Effect.acquireUseRelease(
		Effect.sync(() => Reflect.deleteProperty(globalThis, "document")),
		() => effect,
		() =>
			Effect.sync(() => {
				if (descriptor !== undefined) {
					Object.defineProperty(globalThis, "document", descriptor);
				}
			}),
	);
}

const mounted = Effect.fn("Hydrations.mounted")(function* (state: State, path: string, served: "prerendered" | "app shell") {
	const container = document.createElement("div");
	const modules = state.shellFails ? [marketingModule, appModule, workspaceShellModule] : [marketingModule, appModule];
	let html = SHELL;
	if (served === "prerendered") {
		const pages = yield* inServerRender(inNodeLikeTheBuild(prerenderPages(modules, { auth, notices: Notices })));
		const page = pages.find((candidate) => candidate.path === path);
		if (page === undefined) {
			return yield* Effect.die(new Error(`The build prerendered no page at ${path}`));
		}
		const built = prerenderedDocument(SHELL, page);
		if (Result.isFailure(built)) {
			return yield* Effect.die(new Error(built.failure));
		}
		html = built.success.html;
	}
	const sent = new DOMParser().parseFromString(html, "text/html");
	document.head.innerHTML = sent.head.innerHTML;
	container.innerHTML = sent.getElementById("root")?.innerHTML ?? "";
	document.body.append(container);
	state.container = container;
	state.serverHeading = container.querySelector("h1");
	state.frames.push(screen(container));
	const observer = new MutationObserver(() => {
		state.frames.push(screen(container));
	});
	observer.observe(container, { characterData: true, childList: true, subtree: true });
	yield* Effect.addFinalizer(() => Effect.sync(() => observer.disconnect()));
	const history = createMemoryHistory({ initialEntries: [path] });
	state.history = history;
	const app = clientApp(modules, {
		protocol: sessionBackendProtocol({
			count: 3,
			countReads: 0,
			diaryReads: 0,
			viewer: "",
			workspaceAnswers: state.shellFails ? ["InternalServerError"] : [],
		}),
		url: "memory://prerender",
	});
	const registry = AtomRegistry.make();
	const errors = console.error;
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			console.error = (...args: unknown[]) => {
				state.problems.push(args.map(String).join(" "));
			};
		}),
		() =>
			Effect.sync(() => {
				console.error = errors;
			}),
	);
	const element = (
		<RegistryContext.Provider value={registry}>
			{state.remembered ? (
				<RememberedHost app={app} client={state.client} history={history} session={state.client.session()} />
			) : (
				<HydrateHost app={app} check={state.check} history={history} />
			)}
		</RegistryContext.Provider>
	);
	function onRecoverableError(error: unknown) {
		state.problems.push(`recoverable: ${String(error)}`);
	}
	yield* Effect.acquireRelease(
		Effect.promise(() =>
			reactAct(async () => {
				if (served === "prerendered") {
					state.root = hydrateRoot(container, element, { onRecoverableError });
				} else {
					state.root = createRoot(container, { onRecoverableError });
					state.root.render(element);
				}
				await new Promise<void>((resolve) => {
					queueMicrotask(resolve);
				});
			}),
		),
		() =>
			Effect.sync(() => {
				reactAct(() => {
					state.root?.unmount();
				});
				registry.dispose();
				container.remove();
			}),
	);
});

export function hydratedAt(path: string) {
	return hydrations.trait("page", `the browser hydrates the page the build prerendered at ${path}, before the session check answers`, (state) =>
		mounted(state, path, "prerendered"),
	);
}

export function openedFromAppShellAt(path: string) {
	return hydrations.trait("page", `the browser opens ${path} from the app shell, before the session check answers`, (state) =>
		mounted(state, path, "app shell"),
	);
}

export const aliceRemembered = hydrations.trait("device", "alice's last verified session is remembered on this device", (state) =>
	Effect.gen(function* () {
		state.remembered = true;
		yield* state.client.remember(providerSession("alice", [], 2 * HOUR));
	}),
);

export const shellReadFails = hydrations.trait("device", "the server fails the first read of the signed-in shell's workspace", (state) =>
	Effect.sync(() => {
		state.shellFails = true;
	}),
);
