import { RegistryContext } from "@effect/atom-react";
import { createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { act } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { clientApp } from "#client/app.ts";
import { prerenderPages } from "#client/prerender.ts";
import { auth } from "#test/prerender/auth.ts";
import { HydrateHost, type SessionAnswer } from "#test/prerender/HydrateHost.tsx";
import { appModule, marketingModule } from "#test/prerender/modules.tsx";
import { sessionBackendProtocol } from "#test/session-app/backend.ts";
import { Notices } from "#test/session-app/screens.tsx";

Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });

// The story renders the server's markup and hydrates it in one process, which React's development build reports once per shared context; a browser never runs both renderers.
const ONE_PROCESS = "Detected multiple renderers concurrently rendering the same context provider";

interface State {
	readonly check: SessionAnswer;
	container?: HTMLElement;
	history?: RouterHistory;
	readonly problems: string[];
	root?: Root;
	serverHeading?: Element | null;
}

function opened(state: State) {
	if (state.container === undefined || state.history === undefined) {
		throw new Error("No prerendered page has been hydrated; give the story a hydrated trait");
	}
	return { container: state.container, history: state.history };
}

function acted(line: string, tell: (line: string) => void, run: () => void) {
	tell(line);
	return Effect.promise(() =>
		act(async () => {
			run();
			await new Promise<void>((resolve) => {
				queueMicrotask(resolve);
			});
		}),
	);
}

export const hydrations = storyKit({
	create: () => Effect.succeed<State>({ check: { answer: () => undefined }, problems: [] }),
	name: "a prerendered marketing page hydrating in the browser",
	stages: ["page"],
	verbs: (state, story) => ({
		checkAnswers: (viewer: "alice" | "signed out") =>
			acted(`the session check answers ${viewer}`, story.tell, () =>
				state.check.answer(viewer === "alice" ? { user: { id: "alice", permissions: [] } } : null),
			),
		follow: (name: string) =>
			acted(`the visitor follows the ${name} link`, story.tell, () => {
				const link = [...opened(state).container.querySelectorAll("a")].find((each) => each.textContent === name);
				if (link === undefined) {
					throw new Error(`No link named ${name} on the page`);
				}
				link.click();
			}),
		heading: () => Effect.sync(() => opened(state).container.querySelector("h1")?.textContent ?? "no heading"),
		// Each recoverable hydration error and console error React reported, which a mismatch between server and browser markup produces.
		hydrationProblems: () => Effect.sync(() => [...state.problems]),
		keptServerMarkup: () =>
			Effect.sync(
				() =>
					state.serverHeading !== null && state.serverHeading !== undefined && opened(state).container.querySelector("h1") === state.serverHeading,
			),
		path: () => Effect.sync(() => opened(state).history.location.pathname),
		status: () => Effect.sync(() => opened(state).container.querySelector('[role="status"]')?.textContent ?? "no status"),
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
	if (served === "prerendered") {
		const pages = yield* inNodeLikeTheBuild(prerenderPages([marketingModule, appModule], { auth, notices: Notices }));
		container.innerHTML = pages.find((page) => page.path === path)?.body ?? "";
	}
	document.body.append(container);
	state.container = container;
	state.serverHeading = container.querySelector("h1");
	const history = createMemoryHistory({ initialEntries: [path] });
	state.history = history;
	const app = clientApp([marketingModule, appModule], {
		protocol: sessionBackendProtocol({ count: 3, countReads: 0, diaryReads: 0, viewer: "", workspaceAnswers: [] }),
		url: "memory://prerender",
	});
	const registry = AtomRegistry.make();
	const errors = console.error;
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			console.error = (...args: unknown[]) => {
				const message = args.map(String).join(" ");
				if (!message.includes(ONE_PROCESS)) {
					state.problems.push(message);
				}
			};
		}),
		() =>
			Effect.sync(() => {
				console.error = errors;
			}),
	);
	const element = (
		<RegistryContext.Provider value={registry}>
			<HydrateHost app={app} check={state.check} history={history} />
		</RegistryContext.Provider>
	);
	function onRecoverableError(error: unknown) {
		state.problems.push(`recoverable: ${String(error)}`);
	}
	yield* Effect.acquireRelease(
		Effect.promise(() =>
			act(async () => {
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
			Effect.promise(() =>
				act(async () => {
					state.root?.unmount();
					await new Promise<void>((resolve) => {
						queueMicrotask(resolve);
					});
				}),
			).pipe(
				Effect.andThen(
					Effect.sync(() => {
						registry.dispose();
						container.remove();
					}),
				),
			),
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
