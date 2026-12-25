import { Context, Effect, Layer, Queue } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { TestClock } from "effect/testing";
import { readKeys } from "@shivaedev/changes/keys.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { errorKeys } from "#errors/keys.ts";
import { Invoices } from "#generated/test-support/Invoices.ts";
import { startHost } from "#test/AdminHost.ts";
import { appAuth } from "#test/appAuth.ts";
import { asksClaude } from "#test/asksClaude.ts";
import type { OpenPage } from "#test/openAdminPage.tsx";
import { openTeamPage } from "#test/openTeamPage.ts";
import { postgresLayer, testDatabase } from "#test/postgresLayer.ts";
import type { Member } from "#test/team.ts";

const errorsEngine = Effect.fnUntraced(function* (sendsMail: boolean) {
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
	const open: { page?: OpenPage } = {};
	return {
		...host,
		mail,
		open,
		// The host writes a line after it has answered, so a story waits until the row has been announced.
		recordedOnce: <A, E, R>(failing: Effect.Effect<A, E, R>) => Queue.clear(recorded).pipe(Effect.andThen(failing), Effect.tap(Queue.take(recorded))),
		testing,
	};
});
type Engine = Effect.Success<ReturnType<typeof errorsEngine>>;

function pageOf({ open: { page } }: Engine) {
	if (page === undefined) {
		throw new Error("The errors page is not open");
	}
	return page;
}

const asks = Effect.fnUntraced(function* (engine: Engine, operation: "due" | "print") {
	const rpc = yield* (yield* engine.visit("Bob")).rpc(Invoices);
	return yield* engine.recordedOnce(Effect.exit<unknown, unknown, never>(rpc[`invoices.${operation}`]({ customer: "Miller" })));
}, Effect.scoped);

const asksForReminder = Effect.fnUntraced(function* (engine: Engine, creditIsUsedUp: boolean) {
	const rpc = yield* (yield* engine.visit("Bob")).rpc(Invoices);
	yield* engine.recordedOnce(rpc["invoices.remind"]({ creditIsUsedUp }));
}, Effect.scoped);

const strangerReports = Effect.fnUntraced(function* (engine: Engine, message: string) {
	const browser = yield* httpVisitor(engine.url);
	yield* engine.recordedOnce(
		browser.request("/_platform/errors", {
			body: JSON.stringify({ kind: "error", message, url: "https://app.test/sign-in" }),
			headers: { "content-type": "application/json" },
			method: "POST",
		}),
	);
});

function cards({ container }: OpenPage) {
	return [...container.querySelectorAll('ul[aria-label="Errors"] > li')].map((card) => ({
		happened: card.querySelector("dd")?.textContent,
		reason: card.querySelector("pre")?.textContent ?? "",
		what: [...card.querySelectorAll("div > p")].map(({ textContent }) => textContent).join(": "),
	}));
}

function errorsKit(name: string, sendsMail: boolean) {
	return storyKit({
		around: withIsolatedDatabase,
		clock: "test",
		create: () => errorsEngine(sendsMail),
		inspect: ({ open }) => ({ page: open.page?.container.textContent }),
		layer: postgresLayer,
		name,
		runIf: testDatabase,
		stages: [],
		verbs: (engine, story) => ({
			asksClaude: (person: Member) => {
				story.tell(`${person} asks Claude for the app's errors`);
				return asksClaude(engine, person, "list_app_errors");
			},
			asksForReminder: (assistant: "has no credit left" | "is overloaded") => {
				story.tell(`Bob asks for a reminder, and the assistant ${assistant}`);
				return asksForReminder(engine, assistant === "has no credit left");
			},
			asksWhenDue: () => {
				story.tell("Bob asks when an invoice is due, and the answer holds a date that is none");
				return asks(engine, "due");
			},
			cards: () => Effect.sync(() => cards(pageOf(engine))),
			clicks: (button: string) => Effect.andThen(pageOf(engine).driver.click({ name: button, role: "button" }), pageOf(engine).driver.settle()),
			frames: () => Effect.sync(() => [...pageOf(engine).container.querySelectorAll("li > div li")].map(({ textContent }) => textContent)),
			mails: () => Effect.map(engine.mail.emails(), (mails) => mails.map(({ html, subject, text, to }) => ({ html, subject, text, to }))),
			opens: Effect.fnUntraced(function* (person: Member) {
				story.tell(`${person} opens the errors page`);
				engine.open.page = yield* openTeamPage(engine, person, "/admin/errors");
			}),
			prints: () => {
				story.tell("Bob prints an invoice");
				return asks(engine, "print");
			},
			strangerReports: (message: string) => {
				story.tell(`a browser without a session reports ${message}`);
				return strangerReports(engine, message);
			},
			text: () => Effect.sync(() => pageOf(engine).container.textContent),
			timePasses: (minutes: number, unit: "days" | "minutes" = "minutes") => {
				story.tell(`${minutes} ${unit} pass`);
				return engine.testing.timePasses(`${minutes} ${unit}`);
			},
			untilUpToDate: () => pageOf(engine).driver.sync(),
		}),
	});
}

export const errorsStory = errorsKit("an app's errors page", true);
export const withoutMail = errorsKit("the errors page of an app that sends no mail", false);
