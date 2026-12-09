import { createMemoryHistory } from "@tanstack/react-router";
import { type Duration, Effect, Queue } from "effect";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { rpcSocketHost } from "@shivaedev/test-story/server/rpcSocketHost.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer, watchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { App } from "#test/reconnect/App.tsx";
import { accountHandlers } from "#test/reconnect/accountHandlers.ts";
import { makeAuth } from "#test/reconnect/auth.ts";
import { Accounts } from "#test/reconnect/feature.ts";
import { settleOnSignal } from "#test/reconnect/settleOnSignal.ts";
import { Screen } from "#test/Screen.ts";
import { settleScreen } from "#test/settleScreen.ts";
import { storyRuntime } from "#test/storyRuntime.ts";

export const reconnectSessions = storyKit({
	*create() {
		const clock = yield* watchedClock;
		const runtime = yield* storyRuntime;
		const run = Effect.runPromiseWith(yield* Effect.context());
		const { accounts, layer } = accountHandlers();
		const host = yield* rpcSocketHost(Accounts, layer);
		const auth = yield* makeAuth(runtime);
		const screen = new Screen(() => undefined);
		const errors: string[] = [];
		const history = createMemoryHistory({ initialEntries: ["/"] });
		const view = yield* screen.open(<App auth={auth} errors={errors} history={history} runtime={runtime} url={host.url} />);
		yield* settleScreen(view.container, () => view.container.querySelector('[data-live="live"][data-pending="false"]') === null, screen.tell);
		yield* host.nextHandshake;
		yield* Queue.take(auth.checked);
		yield* Queue.take(auth.started);
		return { accounts, auth, clock, errors, history, host, run, screen, view };
	},
	inspect: ({ accounts, auth, host, view }) =>
		Effect.map(host.handshakes, (handshakes) => ({ accounts, auth: auth.state, handshakes, html: view.container.innerHTML })),
	name: "session recovery over a dropped WebSocket",
	stages: ["screen"],
	verbs: ({ accounts, auth, clock, errors, history, host, run, screen, view }, story) => {
		screen.tell = story.tell;
		return {
			accountReads: () => Effect.sync(() => accounts.reads.length),
			checkIntervals: () => Effect.sync(() => auth.state.checks.slice(2).map(({ at }, index) => at - (auth.state.checks[index + 1]?.at ?? at))),
			checks: () => Effect.sync(() => auth.state.checks.map(({ operation }) => operation)),
			dropSocket: () => screen.act("the server drops the socket", () => Effect.runPromise(host.drop)),
			failSessionChecks: () =>
				Effect.sync(() => {
					story.tell("Better Auth keeps alice's data but reports an unreachable session server");
					auth.state.reachable = false;
				}),
			holdSessionChecks: () =>
				Effect.sync(() => {
					story.tell("the session server holds its next response");
					auth.state.hold = true;
				}),
			nextCheck: () => settleOnSignal("the session check finishes", Queue.take(auth.checked), { clock, root: view.container, tell: story.tell }),
			nextSessionRequest: () =>
				settleOnSignal("the next session request starts", Queue.take(auth.started), { clock, root: view.container, tell: story.tell }),
			queryErrors: () => Effect.sync(() => [...errors]),
			reconnectIntervalPasses: () =>
				settleOnSignal("the socket reconnect interval passes", host.nextHandshake, { clock, root: view.container, tell: story.tell }),
			refusedAccountRequests: () => Effect.sync(() => [...accounts.failures]),
			refuseReconnect: () =>
				Effect.sync(() => {
					story.tell("the next RPC subscription refuses alice's authentication");
					accounts.authorized = false;
				}),
			releaseSessionRead: () =>
				screen.act("the session refetch answers signed out", () => {
					for (const resolve of auth.pending.splice(0)) {
						resolve();
					}
				}),
			restoreSessionChecks: () =>
				Effect.sync(() => {
					story.tell("the session server returns");
					auth.state.reachable = true;
				}),
			resume: (event: "online" | "visibilitychange") => screen.act(`the browser emits ${event}`, () => window.dispatchEvent(new Event(event))),
			retryIntervalPasses: (interval: Duration.Input) =>
				screen.act(`${interval} pass before the next session check`, () =>
					run(untilTimer(interval).pipe(Effect.andThen(passes(interval, Queue.take(auth.checked))))),
				),
			serverReturns: () => {
				story.tell("the RPC server returns");
				return host.accept;
			},
			serverUnavailable: () => {
				story.tell("the RPC server becomes unreachable");
				return host.refuse;
			},
			shown: () => Effect.sync(() => view.container.textContent),
			signedOutAnswer: () =>
				screen.act("the session server confirms signed out", () => {
					auth.state.signedIn = false;
					auth.state.reachable = true;
				}),
			signOut: () => screen.driver(view.container).click({ name: "Sign out", role: "button" }),
			signOutAnswers: () =>
				screen.act("sign-out succeeds and holds its session refetch", () => {
					auth.state.hold = true;
					auth.state.signedIn = false;
					accounts.authorized = false;
					auth.signOutResponse.resolve();
				}),
			signOutBusy: () => Effect.sync(() => view.container.querySelector('button[aria-busy="true"]')?.textContent === "Sign out"),
			signOutIntent: () => Effect.sync(() => (history.location.state.__platformSignOut ? "explicit sign-out" : "ordinary visit")),
			signOutRefused: () => screen.act("the auth server refuses sign-out", () => auth.signOutResponse.reject("Sign-out unavailable")),
			visitSignIn: () => screen.act("the route moves to sign-in before the refetch answers", () => history.push("/sign-in")),
			waitForLive: () =>
				screenDriver({
					act: reactAct,
					clock,
					pending: () => view.container.querySelector('[data-live="live"][data-pending="false"]') === null,
					root: view.container,
					tell: story.tell,
				}).settle(),
		};
	},
});
