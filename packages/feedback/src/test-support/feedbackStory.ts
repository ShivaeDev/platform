import { Context, DateTime, Effect, Queue } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { TestClock } from "effect/testing";
import { errorKeys } from "@shivaedev/admin/errors/keys.ts";
import { UsersPage } from "@shivaedev/admin/users/Page.ts";
import { readKeys } from "@shivaedev/changes/keys.ts";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { withControlledDate } from "@shivaedev/test-story/server/adapters/withControlledDate.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { expectCaughtError } from "@shivaedev/test-story/server/consoleErrorGuard.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { InboxPage } from "#admin/InboxPage.ts";
import { Feedback } from "#generated/Feedback.ts";
import { Access, type Person, TEAM } from "#test/appAuth.ts";
import { feedbackCards } from "#test/feedbackCards.ts";
import { type OpenPage, openPage } from "#test/openPage.tsx";
import { postgresLayer, testDatabase } from "#test/postgresLayer.ts";
import { press } from "#test/press.ts";
import { startHost } from "#test/startHost.ts";

const feedbackEngine = Effect.fnUntraced(function* (sendsMail: boolean) {
	const mail = yield* inbox();
	const host = yield* startHost(sendsMail ? mail.mailerLayer : undefined);
	yield* domFetch(host.baseUrl);
	const people = yield* Effect.all({ ada: host.signedIn("ada", { role: TEAM.ada }), bob: host.signedIn("bob", { role: TEAM.bob }) });
	const recorded = yield* Queue.unbounded<void>();
	const reactivity = Context.get(host.context, Reactivity.Reactivity);
	yield* Effect.acquireRelease(
		Effect.sync(() => reactivity.registerUnsafe(readKeys([errorKeys.list]), () => Queue.offerUnsafe(recorded, undefined))),
		(stop) => Effect.sync(stop),
	);
	const screen: { onCaughtError: (error: unknown) => void; page?: OpenPage } = { onCaughtError: () => undefined };
	return { host, mail, people, recorded, screen };
});
type Engine = Effect.Success<ReturnType<typeof feedbackEngine>>;

function pageOf({ screen: { page } }: Engine) {
	if (page === undefined) {
		throw new Error("No page is open");
	}
	return page;
}

const opens = Effect.fnUntraced(function* (engine: Engine, person: Person, path: string) {
	yield* engine.screen.page?.close ?? Effect.void;
	const { protocol, user } = engine.people[person];
	engine.screen.page = yield* openPage(
		{
			onCaughtError: engine.screen.onCaughtError,
			protocol,
			session: { session: { id: person }, user: { id: user.id, permissions: Access.grants(TEAM[person]) } },
			tell: () => undefined,
		},
		path,
	);
});

const deletesAccount = Effect.fnUntraced(function* ({ people }: Engine, person: Person) {
	const rpc = yield* people.ada.rpc(UsersPage.contract);
	yield* rpc["admin.users.delete"]({ userId: people[person].user.id });
}, Effect.scoped);

const says = Effect.fnUntraced(function* ({ people }: Engine, person: Person, text: string) {
	const rpc = yield* people[person].rpc(Feedback);
	return yield* answered(rpc["feedback.send"]({ path: "/", steps: [], text }));
}, Effect.scoped);

const guestSays = Effect.fnUntraced(function* ({ host }: Engine, text: string) {
	const guest = yield* host.visitor();
	yield* guest.request("/api/auth/sign-in/anonymous", { body: "{}", headers: { "content-type": "application/json" }, method: "POST" });
	const rpc = yield* guest.rpc(Feedback);
	return yield* answered(rpc["feedback.send"]({ path: "/", steps: [], text }));
}, Effect.scoped);

const readsInbox = Effect.fnUntraced(function* ({ people }: Engine, person: Person) {
	const rpc = yield* people[person].rpc(InboxPage.contract);
	return yield* answered(rpc["admin.feedback.entries"]({}));
}, Effect.scoped);

function feedbackKit(name: string, sendsMail: boolean) {
	return storyKit({
		around: (effect) => withIsolatedDatabase(withControlledDate(effect)),
		clock: DateTime.makeUnsafe("2026-10-14T12:00:00Z"),
		create: () => feedbackEngine(sendsMail),
		inspect: () => ({ page: document.body.textContent }),
		layer: postgresLayer,
		name,
		runIf: testDatabase,
		stages: ["host"],
		verbs: (engine, story) => ({
			cards: (list: string) => Effect.sync(() => feedbackCards(list)),
			clicks: (button: string) => Effect.andThen(pageOf(engine).driver.click({ name: button, role: "button" }), pageOf(engine).driver.settle()),
			deletesAccount: (person: Person) => {
				story.tell(`ada deletes the account of ${person}`);
				return deletesAccount(engine, person);
			},
			errorRecorded: () => Queue.take(engine.recorded),
			goesTo: (path: string) => {
				story.tell(`they go on to ${path}`);
				return pageOf(engine).goTo(path);
			},
			guestSays: (text: string) => {
				story.tell("a guest tries the app and sends feedback");
				return Effect.andThen(TestClock.adjust("1 minute"), guestSays(engine, text));
			},
			mails: () =>
				Effect.andThen(
					engine.host.jobs.runUntilIdle(),
					Effect.map(engine.mail.emails(), (mails) => mails.map(({ html, replyTo, subject, text, to }) => ({ html, replyTo, subject, text, to }))),
				),
			opens: (person: Person, path: string) => {
				story.tell(`${person} opens ${path}`);
				return opens(engine, person, path);
			},
			presses: (button: string, times: number) => {
				story.tell(`they press ${button} ${times} times`);
				return Effect.andThen(Effect.replicateEffect(press(button), times, { discard: true }), pageOf(engine).driver.settle());
			},
			readsInbox: (person: Person) => readsInbox(engine, person),
			says: (person: Person, text: string) => Effect.andThen(TestClock.adjust("1 minute"), says(engine, person, text)),
			text: () => Effect.sync(() => document.body.textContent),
			untilUpToDate: () => pageOf(engine).driver.sync(),
			writes: (text: string) => pageOf(engine).driver.enter("textarea", text),
		}),
	});
}

export const feedbackStory = feedbackKit("an app that asks for feedback", true);
export const withoutMail = feedbackKit("an app that asks for feedback and sends no mail", false);

export function pageFailsWith(message: string) {
	return feedbackStory.trait("host", `a page fails with ${message}`, function* ({ screen }) {
		screen.onCaughtError = yield* expectCaughtError((error) => error instanceof Error && error.message === message);
	});
}
