import { type AnyRouter, createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { Clock, Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { TestClock } from "effect/testing";
import { act } from "react";
import { activityScreenSignal, clientActivity, isClientIdle } from "@shivaedev/contract/clientActivity.ts";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { ScreenClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { type AppConnection, clientApp } from "#client/app.ts";
import { timesWords } from "#test/outcomeWords.ts";
import { type Answer, type LocalAnswer, type ReportBackend, reportProtocol } from "#test/query-failures/backend.ts";
import { Host, type Wording } from "#test/query-failures/Host.tsx";
import { reportsModule } from "#test/query-failures/reportsModule.tsx";
import { OwnFailureScreen } from "#test/query-failures/screens.tsx";
import { type Screen, screenWarnings } from "#test/Screen.ts";
import { screenKit } from "#test/screenKit.ts";

interface State {
	readonly backend: ReportBackend;
	readonly clock: ScreenClock;
	connection?: AppConnection;
	history?: RouterHistory;
	router?: AnyRouter;
	readonly runtime: Atom.RuntimeFactory;
	view?: Rendered;
}

function opened(state: State) {
	if (state.view === undefined || state.connection === undefined || state.history === undefined) {
		throw new Error("No report app is open; give the story an opened trait");
	}
	return { connection: state.connection, container: state.view.container };
}

function driver(state: State, screen: Screen, settledWhen?: typeof isClientIdle) {
	const { connection, container } = opened(state);
	return screen.driver(container, activityScreenSignal(clientActivity(connection), settledWhen));
}

function retryingDriver(state: State, screen: Screen) {
	const { connection, container } = opened(state);
	return screenDriver({
		act,
		activity: activityScreenSignal(clientActivity(connection), isClientIdle),
		clock: state.clock,
		root: container,
		tell: screen.tell,
	});
}

function isScreenClock(clock: Clock.Clock): clock is ScreenClock {
	return "advanceNext" in clock;
}

function routeLoaded(router: AnyRouter) {
	return new Promise<void>((resolve) => {
		const stop = router.subscribe("onResolved", () => {
			stop();
			resolve();
		});
	});
}

type Settling = ReturnType<ReturnType<typeof driver>["settle"]>;

function settle(state: State, screen: Screen, settledWhen?: typeof isClientIdle): Effect.Effect<void, Effect.Error<Settling>> {
	return Effect.suspend(() => driver(state, screen, settledWhen).settle()).pipe(
		Effect.andThen(
			Effect.suspend(() => {
				const { router } = state;
				if (router === undefined || (router.state.status === "idle" && !router.state.isLoading)) {
					return Effect.void;
				}
				return screen.act("the route finishes loading", () => routeLoaded(router)).pipe(Effect.andThen(settle(state, screen, settledWhen)));
			}),
		),
	);
}

function settled(state: State, screen: Screen, action: () => Effect.Effect<unknown>, settledWhen?: typeof isClientIdle) {
	return Effect.suspend(action).pipe(Effect.andThen(settle(state, screen, settledWhen)));
}

function pressAndAwaitRead(state: State, screen: Screen, button: "Refresh" | "Retry") {
	return settled(state, screen, () => driver(state, screen).click({ name: button, role: "button" }), isClientIdle);
}

function secondPasses(screen: Screen, which: string) {
	return Effect.flatMap(Effect.context(), (context) =>
		screen.act(`${which} passes with the report open`, () => Effect.runPromiseWith(context)(TestClock.adjust("1 second"))),
	);
}

function texts(state: State, selector: string) {
	return [...opened(state).container.querySelectorAll(selector)].map((element) => element.textContent ?? "");
}

export const reportApps = storyKit(
	screenKit(
		"an app whose routes load a report",
		(clock): State => {
			const runtime = Atom.context({ memoMap: Layer.makeMemoMapUnsafe() });
			runtime.addGlobalLayer(Layer.succeed(Clock.Clock, clock));
			if (!isScreenClock(clock)) {
				throw new Error("The report app needs the story's watched test clock");
			}
			return { backend: { answers: [], localAnswers: [], reads: 0, title: "Quarterly report" }, clock, runtime };
		},
		(state, screen) => ({
			browserResumes: (event: "online" | "visibilitychange") =>
				settled(
					state,
					screen,
					() =>
						screen.act(event === "online" ? "the browser comes back online" : "the page becomes visible again", () => {
							window.dispatchEvent(new Event(event));
						}),
					isClientIdle,
				),
			edit: (title: string) => settled(state, screen, () => driver(state, screen).enter({ name: "Title", role: "textbox" }, title)),
			heading: () => Effect.sync(() => opened(state).container.querySelector("h1")?.textContent ?? "no heading"),
			noticeActions: () => Effect.sync(() => texts(state, "[data-notice] > button")),
			// A notice's own paragraph holds its words; the buttons beside it are the host's.
			notices: () => Effect.sync(() => texts(state, "[data-notice] > p")),
			pressRefresh: () => pressAndAwaitRead(state, screen, "Refresh"),
			pressRetry: () => pressAndAwaitRead(state, screen, "Retry"),
			reads: () => Effect.sync(() => timesWords(state.backend.reads)),
			retryOffered: () => Effect.sync(() => texts(state, "button").includes("Retry")),
			retryShows: (text: string) => {
				screen.tell(`the query's retry waits pass until the screen shows ${text}`);
				return retryingDriver(state, screen)
					.findText(text)
					.pipe(Effect.andThen(settle(state, screen, isClientIdle)));
			},
			screenFailure: () => Effect.sync(() => texts(state, "[role='alert']:not([data-notice])")),
			secondsPass: (seconds: number) =>
				Effect.forEach(
					Array.from({ length: seconds }, (_, second) => second + 1),
					(second) => settled(state, screen, () => secondPasses(screen, `second ${second} of ${seconds}`), isClientIdle),
					{ discard: true },
				),
			serverAnswers: (...answers: readonly Answer[]) =>
				Effect.sync(() => {
					screen.tell(`the server answers the next reads with ${answers.join(", then ")}`);
					state.backend.answers.push(...answers);
				}),
			serverRenames: (title: string) =>
				Effect.sync(() => {
					screen.tell(`the report is renamed to ${title} on the server`);
					state.backend.title = title;
				}),
			shows: (text: string) =>
				driver(state, screen, isClientIdle)
					.findText(text)
					.pipe(Effect.andThen(settle(state, screen, isClientIdle))),
			summaryAnswers: (...answers: readonly LocalAnswer[]) =>
				Effect.sync(() => {
					screen.tell(`the browser's next summary reads answer ${answers.join(", then ")}`);
					state.backend.localAnswers.push(...answers);
				}),
			title: () => Effect.sync(() => opened(state).container.querySelector<HTMLInputElement>("input[aria-label='Title']")?.value ?? "no title"),
		}),
	),
);

function outageWording(failure: { readonly kind: string }) {
	return { message: `Out of service (${failure.kind})` };
}

const WORDINGS = {
	"its default failure wording": {},
	"its failure host's own wording": { failure: outageWording },
	"its own failure screen for every route": { failure: outageWording, loadFailure: OwnFailureScreen },
} satisfies Record<string, Wording>;

export function openedAt(
	path: string,
	wording: keyof typeof WORDINGS = "its default failure wording",
	firstAnswer?: Answer | Exclude<LocalAnswer, "the summary">,
) {
	const first = firstAnswer === undefined ? "" : `, whose first read answers ${firstAnswer}`;
	return reportApps.trait("screen", `alice opens an app with ${wording} at ${path}${first}`, function* ({ screen, state }) {
		if (firstAnswer === "a defect" || firstAnswer === "an untagged failure") {
			state.backend.localAnswers.push(firstAnswer);
		} else if (firstAnswer !== undefined) {
			state.backend.answers.push(firstAnswer);
		}
		const app = clientApp([reportsModule(state.backend)], {
			protocol: reportProtocol(state.backend),
			runtime: state.runtime,
			url: "memory://report-app",
		});
		state.history = createMemoryHistory({ initialEntries: [path] });
		state.view = yield* screen.open(
			<Host
				app={{
					...app,
					connect: (session, registry) => {
						state.connection = app.connect(session, registry);
						return state.connection;
					},
				}}
				history={state.history}
				routed={(router) => {
					state.router = router;
				}}
				wording={WORDINGS[wording]}
			/>,
			// The route's error boundary catches the failed first read, as React reports to every boundary.
			firstAnswer === undefined ? undefined : { onCaughtError: screenWarnings.expectCaughtError(() => true) },
		);
		yield* settle(state, screen);
	});
}
