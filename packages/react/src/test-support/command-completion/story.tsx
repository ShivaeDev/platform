import { Deferred, Effect } from "effect";
import { startTransition } from "react";
import { Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { completionClient, Rejected } from "#test/command-completion/client.ts";
import { type CompletionScreen, CompletionView } from "#test/command-completion/view.tsx";
import { timesWords } from "#test/outcomeWords.ts";
import type { Screen } from "#test/Screen.ts";
import { screenKit } from "#test/screenKit.ts";
import { settleScreen } from "#test/settleScreen.ts";

type Title = "first" | "second";

interface State {
	current: CompletionScreen;
	view?: Rendered;
}

function view(state: State) {
	if (!state.view) {
		throw new Error("Command screen is not open");
	}
	return state.view;
}

function output(state: State) {
	const found = view(state).container.querySelector("output");
	if (!found) {
		throw new Error("Command screen has no output");
	}
	return found;
}

function settle(state: State, screen: Screen, pending: () => boolean = () => false) {
	return Effect.suspend(() => settleScreen(view(state).container, pending, screen.tell, state.current.client.activity));
}

function finish(
	state: State,
	screen: Screen,
	title: Title,
	line: string,
	answer: (gate: ReturnType<typeof state.current.client.command>["gate"]) => void,
	changed: boolean,
) {
	const { client } = state.current;
	const { finished, gate } = client.command(title);
	return screen
		.act(line, async () => {
			answer(gate);
			await Effect.runPromise(Deferred.await(finished));
			if (changed) {
				await Effect.runPromise(Deferred.await(client.rereading));
			}
		})
		.pipe(Effect.andThen(settle(state, screen)));
}

function commandVerbs(state: State, screen: Screen) {
	return {
		answerList: (value: string) =>
			screen
				.act(`the server's list read answers with ${value}`, async () => {
					Deferred.doneUnsafe(state.current.client.refetch, Effect.succeed(value));
					await Effect.runPromise(Deferred.await(state.current.client.refetched));
				})
				.pipe(Effect.andThen(settle(state, screen, () => view(state).container.querySelector("[data-list]")?.textContent !== value))),
		commit: (changes: Partial<CompletionScreen>, line: string) =>
			screen.act(line, async () => {
				state.current = { ...state.current, ...changes };
				await view(state).render(<CompletionView state={state.current} />);
			}),
		complete: (title: Title, value: string) =>
			finish(state, screen, title, `the server completes ${title} with ${value}`, (gate) => Deferred.doneUnsafe(gate, Effect.succeed(value)), true),
		dispatch: (title: Title) =>
			screen.act(`dispatch ${title}`, async () => {
				await Effect.runPromise(screen.driver(view(state).container).click({ name: title, role: "button" }));
				await Effect.runPromise(Deferred.await(state.current.client.command(title).arrived));
			}),
		reject: (title: Title, failure: "Rejected" | "Unauthorized") =>
			finish(
				state,
				screen,
				title,
				`the server rejects ${title} as ${failure}`,
				(gate) =>
					Deferred.doneUnsafe(
						gate,
						Effect.fail(failure === "Unauthorized" ? new Unauthorized({ message: "Sign in to continue" }) : new Rejected({ reason: "Locked" })),
					),
				false,
			),
	};
}

export const commands = storyKit(
	screenKit(
		"command completions",
		(): State => ({
			current: {
				attempts: [],
				callback: "original",
				client: completionClient(),
				concurrent: false,
				defect: false,
				notices: [],
				rechecks: 0,
				session: "alice",
				uninterruptible: false,
			},
		}),
		(state, screen) => {
			const verbs = commandVerbs(state, screen);
			return {
				...verbs,
				actionPending: () => Effect.sync(() => output(state).getAttribute("data-pending")),
				callbackShown: () => Effect.sync(() => view(state).container.querySelector("[data-callback]")?.textContent),
				defectShown: () => Effect.sync(() => view(state).container.querySelector("pre")?.textContent?.split("\n")[0]),
				finished: () => Effect.sync(() => [...state.current.client.finished]),
				listReads: () => Effect.sync(() => state.current.client.reads()),
				listShown: () => Effect.sync(() => view(state).container.querySelector("[data-list]")?.textContent),
				notices: () => Effect.sync(() => [...state.current.notices]),
				publishedNotices: () => Effect.sync(() => [...view(state).container.querySelectorAll("article")].map((notice) => notice.textContent)),
				rechecks: () => Effect.sync(() => timesWords(state.current.rechecks)),
				refreshList: () => screen.driver(view(state).container).click({ name: "Refresh list", role: "button" }),
				renderAgain: () => verbs.commit({}, "render the command screen again"),
				renderedCallbacks: () => Effect.sync(() => [...state.current.attempts]),
				startAbandonedRender: () =>
					screen.act("start a render with an uncommitted callback that never commits", () => {
						const next = { ...state.current, callback: "uncommitted", suspend: Promise.withResolvers<void>().promise };
						startTransition(() => {
							void view(state).render(<CompletionView state={next} />);
						});
					}),
				switchCallback: (callback: string) => verbs.commit({ callback }, `commit a render whose completion callback is ${callback}`),
			};
		},
	),
);

type Options = Partial<Pick<CompletionScreen, "concurrent" | "defect" | "uninterruptible">>;

function* open({ screen, state }: { readonly screen: Screen; readonly state: State }, options: Options) {
	state.current = { ...state.current, ...options };
	state.view = yield* screen.open(<CompletionView state={state.current} />);
	yield* settle(state, screen);
}

function optionWords(options: Options) {
	const words = [
		options.concurrent && "concurrent",
		options.uninterruptible && "uninterruptible",
		options.defect && "whose success callback throws",
	].filter(Boolean);
	return words.length === 0 ? "" : ` (${words.join(", ")})`;
}

export function firstHeld(options: Options = {}) {
	return commands.trait("screen", `alice's command first${optionWords(options)} is held by the server`, function* (engine) {
		yield* open(engine, options);
		yield* commandVerbs(engine.state, engine.screen).dispatch("first");
	});
}

export function firstAndSecondHeld() {
	return commands.trait("screen", "alice's concurrent commands first and second are both held by the server", function* (engine) {
		yield* open(engine, { concurrent: true });
		const { dispatch } = commandVerbs(engine.state, engine.screen);
		yield* dispatch("first");
		yield* dispatch("second");
	});
}

export function secondFinishedFirstHeld(finished: "completed" | "Unauthorized") {
	return commands.trait(
		"screen",
		`alice's concurrent command second was ${finished === "completed" ? "completed with B" : "rejected as Unauthorized"} while first is held`,
		function* (engine) {
			yield* open(engine, { concurrent: true });
			const { complete, dispatch, reject } = commandVerbs(engine.state, engine.screen);
			yield* dispatch("first");
			yield* dispatch("second");
			yield* finished === "completed" ? complete("second", "B") : reject("second", "Unauthorized");
		},
	);
}

export function firstSupersededBySecond() {
	return commands.trait("screen", "alice dispatched second while first was held, superseding first", function* (engine) {
		yield* open(engine, {});
		const { dispatch } = commandVerbs(engine.state, engine.screen);
		yield* dispatch("first");
		yield* dispatch("second");
	});
}

export function firstHeldAcrossSessionChange(callback: "bob" | "original") {
	return commands.trait(
		"screen",
		`alice's uninterruptible command first is held while bob's session replaces hers${callback === "bob" ? " with bob's callback" : ""}`,
		function* (engine) {
			yield* open(engine, { uninterruptible: true });
			const { commit, dispatch } = commandVerbs(engine.state, engine.screen);
			yield* dispatch("first");
			yield* commit({ callback, session: "bob" }, "bob's session replaces alice's");
		},
	);
}

export function outgoingFinishedForBob() {
	return commands.trait("screen", "bob's session replaced alice's while her command first was held, and first then completed", function* (engine) {
		yield* open(engine, { uninterruptible: true });
		const { commit, complete, dispatch } = commandVerbs(engine.state, engine.screen);
		yield* dispatch("first");
		yield* commit({ callback: "bob", session: "bob" }, "bob's session replaces alice's");
		yield* complete("first", "A");
	});
}

export function firstFinished(finished: "completed" | "Unauthorized") {
	return commands.trait(
		"screen",
		`alice's command first was ${finished === "completed" ? "completed with A" : "rejected as Unauthorized"}`,
		function* (engine) {
			yield* open(engine, {});
			const { complete, dispatch, reject } = commandVerbs(engine.state, engine.screen);
			yield* dispatch("first");
			yield* finished === "completed" ? complete("first", "A") : reject("first", "Unauthorized");
		},
	);
}
