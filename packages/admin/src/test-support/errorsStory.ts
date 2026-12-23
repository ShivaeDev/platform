import { Context, Effect, Layer, Queue, type Scope } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { TestClock } from "effect/testing";
import { readKeys } from "@shivaedev/changes/keys.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { errorKeys } from "#errors/keys.ts";
import { Invoices } from "#generated/test-support/Invoices.ts";
import { Access } from "#test/Access.ts";
import { startHost } from "#test/AdminHost.ts";
import { appAuth } from "#test/appAuth.ts";
import { type OpenPage, openAdminPage } from "#test/openAdminPage.tsx";
import { postgresLayer, testDatabase } from "#test/postgresLayer.ts";
import { type Member, TEAM } from "#test/team.ts";

const start = Effect.fnUntraced(function* (sendsMail: boolean) {
	const testing = makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) });
	const mail = yield* inbox();
	const host = yield* startHost(appAuth, {
		jobs: { runIn: "web", ...(sendsMail ? { services: mail.mailerLayer } : {}) },
		queues: [],
		replacements: Layer.succeed(JobsClientFactory, testing.clientFactory),
	});
	const recorded = yield* Queue.unbounded<void>();
	const reactivity = Context.get(host.context, Reactivity.Reactivity);
	yield* Effect.acquireRelease(
		Effect.sync(() => reactivity.registerUnsafe(readKeys([errorKeys.list]), () => Queue.offerUnsafe(recorded, undefined))),
		(stop) => Effect.sync(stop),
	);
	const visit = Effect.fnUntraced(function* (person: Member) {
		const browser = yield* httpVisitor(host.url);
		yield* browser.seedCookies(host.team[person].cookies);
		return browser;
	});
	return { ...host, mail, recorded, testing, visit };
});

interface State {
	host?: Effect.Success<ReturnType<typeof start>>;
	page?: OpenPage;
	sendsMail: boolean;
}

function hostOf({ host }: State) {
	if (host === undefined) {
		throw new Error("The app has not started");
	}
	return host;
}

function pageOf({ page }: State) {
	if (page === undefined) {
		throw new Error("No page is open");
	}
	return page;
}

// The host writes a line after it has answered, so a story waits until the row has been announced.
const recordedOnce = Effect.fnUntraced(function* <A, E, R>(state: State, failing: Effect.Effect<A, E, R>) {
	const { recorded } = hostOf(state);
	yield* Queue.clear(recorded);
	const answer = yield* failing;
	yield* Queue.take(recorded);
	return answer;
});

const prints = Effect.fnUntraced(function* (state: State) {
	const rpc = yield* (yield* hostOf(state).visit("Bob")).rpc(Invoices);
	return yield* recordedOnce(state, answered(rpc["invoices.print"]({ customer: "Mrs. Miller" })));
}, Effect.scoped);

const opens = Effect.fnUntraced(function* (state: State, person: Member) {
	const { team, visit } = hostOf(state);
	const { session, user } = team[person];
	const { protocol } = yield* visit(person);
	state.page = yield* openAdminPage(
		{
			protocol,
			roleNames: {},
			session: { session: { id: session.id }, user: { id: user.id, permissions: Access.grants(TEAM[person]) } },
			signOut: Effect.void,
			tell: () => undefined,
		},
		"/admin/errors",
	);
});

function cards({ container }: OpenPage) {
	return [...container.querySelectorAll('ul[aria-label="Errors"] > li')].map((card) => ({
		happened: card.querySelector("dd")?.textContent,
		reason: card.querySelector("pre")?.textContent ?? "",
		what: [...card.querySelectorAll("div > p")].map(({ textContent }) => textContent).join(" in "),
	}));
}

export const errorsStory = storyKit({
	after: {
		*app(state) {
			state.host = yield* start(state.sendsMail);
		},
	},
	around: withIsolatedDatabase,
	clock: "test",
	*create(): Effect.fn.Return<State, never, Scope.Scope> {
		return yield* Effect.succeed({ sendsMail: true });
	},
	inspect: ({ page }) => ({ page: page?.container.textContent }),
	layer: postgresLayer,
	name: "an app's errors page",
	runIf: testDatabase,
	stages: ["app", "page"],
	verbs: (state, story) => ({
		cards: () => Effect.sync(() => cards(pageOf(state))),
		clicks: (name: string) => Effect.andThen(pageOf(state).driver.click({ name, role: "button" }), pageOf(state).driver.settle()),
		fiveMinutesPass: () => {
			story.tell("five minutes pass");
			return hostOf(state).testing.timePasses("5 minutes");
		},
		mails: () => Effect.map(hostOf(state).mail.emails(), (mails) => mails.map(({ html, subject, text, to }) => ({ html, subject, text, to }))),
		opens: (person: Member) => {
			story.tell(`${person} opens the errors page`);
			return opens(state, person);
		},
		prints: () => {
			story.tell("Bob prints an invoice");
			return prints(state);
		},
		strangerReports: (message: string) => {
			story.tell(`a browser without a session reports ${message}`);
			return recordedOnce(
				state,
				Effect.flatMap(httpVisitor(hostOf(state).url), (browser) =>
					browser.request("/_platform/errors", {
						body: JSON.stringify({ kind: "error", message, url: "https://app.test/sign-in" }),
						headers: { "content-type": "application/json" },
						method: "POST",
					}),
				).pipe(Effect.map(({ status }) => status)),
			);
		},
		text: () => Effect.sync(() => pageOf(state).container.textContent),
		untilUpToDate: () => pageOf(state).driver.sync(),
	}),
});

export const sendsNoMail = errorsStory.trait("app", "the app has no mailer", (state) => {
	state.sendsMail = false;
});
