import { ConfigProvider, DateTime, Effect } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { emailLink } from "@shivaedev/test-kits/email/link.ts";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { openApp } from "#test-support/appScreen.tsx";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";
import { startWorker } from "#test-support/worker.ts";

const production = ConfigProvider.fromUnknown({ "NODE_ENV": "production" });

export const passwordReset = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const mail = yield* inbox();
		const host = yield* startHost();
		yield* mintUser(AppAuth, host, "alice");
		// Only a production worker sends its emails instead of logging them.
		const worker = yield* startWorker({ "EMAIL_FROM": "Accounts <accounts@app.test>", "RESEND_API_KEY": "re_story" }).pipe(
			Effect.provideService(ProcessConfigProvider, production),
		);
		const visitor = yield* httpVisitor(host.baseUrl);
		return { ...(yield* openApp({ host, route: "/account", visitor })), mail, visitor, worker };
	},
	inspect: ({ history, view }) => ({ route: history.location.pathname, text: view.container.textContent }),
	layer: postgres,
	name: "password reset",
	runIf: testDatabase,
	stages: [],
	verbs: (engine, story) => {
		const screen = uiScreenVerbs(engine, story.tell);
		const visits = Effect.fn("PasswordReset.visits")(function* (address: string) {
			yield* act(Effect.sync(() => engine.history.push(address)));
			yield* screen.settle();
		});
		return {
			...screen,
			asksForPasswordReset: Effect.fn("PasswordReset.asksForPasswordReset")(function* () {
				story.tell("alice asks for a password reset email");
				yield* engine.visitor.request("/api/auth/request-password-reset", {
					body: JSON.stringify({ email: "alice@app.test" }),
					headers: { "content-type": "application/json" },
					method: "POST",
				});
				yield* engine.worker.finishesJobs();
			}),
			opensEmailedLink: Effect.fn("PasswordReset.opensEmailedLink")(function* () {
				story.tell("alice opens the link in the email");
				const { pathname, search } = new URL(yield* emailLink(yield* engine.mail.nextEmail));
				yield* visits(`${pathname}${search}`);
			}),
			visits,
		};
	},
});
