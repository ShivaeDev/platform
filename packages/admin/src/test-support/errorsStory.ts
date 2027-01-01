import { Effect, Layer } from "effect";
import { TestClock } from "effect/testing";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { errorKeys } from "#errors/keys.ts";
import { Invoices } from "#generated/test-support/Invoices.ts";
import { startHost } from "#test/AdminHost.ts";
import { announcedAfter } from "#test/announcedAfter.ts";
import { appAuth } from "#test/appAuth.ts";
import { asksClaude } from "#test/asksClaude.ts";
import type { OpenPage } from "#test/openAdminPage.ts";
import { openTeamPage } from "#test/openTeamPage.ts";
import { postgresLayer, testDatabase } from "#test/postgresLayer.ts";
import type { Member } from "#test/team.ts";

const errorsEngine = Effect.fnUntraced(function* (sendsMail: boolean) {
	const testing = makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) });
	const mail = yield* inbox();
	const host = yield* startHost(appAuth, {
		jobs: { runIn: "web", ...(sendsMail ? { services: mail.mailerLayer } : {}) },
		registrations: [],
		replacements: Layer.succeed(JobsClientFactory, testing.clientFactory),
	});
	const open: { page?: OpenPage } = {};
	return {
		...host,
		mail,
		open,
		recordedOnce: yield* announcedAfter(host.context, errorKeys.list),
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

const asksForOverdue = Effect.fnUntraced(function* (engine: Engine) {
	const rpc = yield* (yield* engine.visit("Bob")).rpc(Invoices);
	yield* engine.recordedOnce(Effect.exit<unknown, unknown, never>(rpc["invoices.overdue"]()));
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
			asksForOverdue: () => {
				story.tell("Bob asks for the overdue invoices, and the query names a column that is none");
				return asksForOverdue(engine);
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
			mailServiceIsAway: () => {
				story.tell("the mail service answers 503 until it is back");
				return Effect.map(
					engine.mail.endpoint.scriptFault("send", { kind: "status", reply: { body: {}, status: 503 } }, { repeat: true }),
					({ lift }) => lift,
				);
			},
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
