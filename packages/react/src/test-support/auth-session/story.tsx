import { Clock, type Duration, Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { TestClock } from "effect/testing";
import { appResume, ResumeSource } from "@shivaedev/contract/resume.ts";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import { randomDraw } from "@shivaedev/test-story/server/randomDraw.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { sessionClient } from "#test/auth-session/client.ts";
import { type Frame, SessionView } from "#test/auth-session/view.tsx";
import { screenKit } from "#test/screenKit.ts";

interface State {
	readonly client: ReturnType<typeof sessionClient>;
	readonly clock: Clock.Clock;
	readonly frames: Frame[];
	readonly nativeResumes: Set<() => void>;
	readonly randomness: { draw: number };
	view?: Rendered;
}
function view(state: State) {
	if (!state.view) {
		throw new Error("No session screen");
	}
	return state.view;
}
export const sessions = storyKit(
	screenKit(
		"auth session",
		(clock): State => {
			const nativeResumes = new Set<() => void>();
			// The app provides one source to its runtimes: the page's events and its native shell's resume.
			const resume = appResume({
				native: (listener) => {
					nativeResumes.add(listener);
					return () => nativeResumes.delete(listener);
				},
				window,
			});
			// Effect's random draw starts at the middle of its range, where a jittered retry waits exactly its base delay. The runtime reads the
			// draw when the screen first uses it, after the traits.
			const randomness = { draw: 0.5 };
			const draws = Layer.suspend(() => randomDraw(randomness.draw));
			return {
				client: sessionClient(Atom.runtime(Layer.mergeAll(Layer.succeed(Clock.Clock, clock), Layer.succeed(ResumeSource, resume), draws))),
				clock,
				frames: [],
				nativeResumes,
				randomness,
			};
		},
		(state, screen) => ({
			answer: () => screen.act("the session read answers from stored user data", state.client.answer),
			completedFrames: () => state.frames.filter((frame) => frame.completed),
			malformPermissions: () => screen.act("the session answers with malformed permission grants", state.client.malformPermissions),
			nativeAppResumes: () =>
				screen.act("the native app comes back to the foreground", () => {
					for (const resume of state.nativeResumes) {
						resume();
					}
				}),
			passes: (interval: Duration.Input) =>
				screen.act(`${interval} pass`, () => Effect.runPromise(TestClock.adjust(interval).pipe(Effect.provideService(Clock.Clock, state.clock)))),
			press: (label: "Rename" | "Verify" | "Refresh") => screen.driver(view(state).container).click({ name: label, role: "button" }),
			refuse: () => screen.act("the session read is refused", state.client.refuse),
			reject: () => screen.act("the session connection rejects", state.client.reject),
			resumes: (event: "online" | "pageshow" | "visibilitychange") =>
				screen.act(`the browser emits ${event}`, () =>
					event === "visibilitychange" ? document.dispatchEvent(new Event(event, { bubbles: true })) : window.dispatchEvent(new Event(event)),
				),
			sessionRequests: () => Effect.sync(state.client.reads),
			shown: () => ({
				busy: view(state).container.querySelector("section")?.getAttribute("aria-busy"),
				grants: view(state).container.querySelector("section")?.getAttribute("data-grants"),
				text: view(state).container.textContent,
			}),
			signOut: () => screen.act("the auth owner clears its session", state.client.signOut),
			waitForMutation: () =>
				screen.act("await the mutation's outcome", () =>
					Effect.runPromise(AtomRegistry.getResult(view(state).registry, state.client.mutation, { suspendOnWaiting: true }).pipe(Effect.result)),
				),
		}),
	),
);
export const lowestDraw = sessions.trait("screen", "Effect's random source draws its lowest value", ({ state }) =>
	Effect.sync(() => {
		state.randomness.draw = 0;
	}),
);
export function sessionLoading() {
	return sessions.trait("screen", "the session read is pending", function* ({ screen, state }) {
		state.view = yield* screen.open(<SessionView client={state.client} frames={state.frames} />);
	});
}
export function sessionReady() {
	return sessions.trait("screen", "Alice's session is on screen", function* ({ screen, state }) {
		state.view = yield* screen.open(<SessionView client={state.client} frames={state.frames} />);
		yield* screen.act("the initial session read answers", state.client.answer);
	});
}
