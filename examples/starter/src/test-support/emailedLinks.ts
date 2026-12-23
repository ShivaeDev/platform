import { DateTime, Effect } from "effect";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { emailLink } from "@shivaedev/test-kits/email/link.ts";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { openApp } from "#test-support/appScreen.tsx";
import { startHost, startWorker } from "#test-support/host.ts";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const emailedLinks = storyKit({
	...postgres,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const mail = yield* inbox();
		const host = yield* startHost();
		yield* mintUser(AppAuth, host, "alice");
		const worker = yield* startWorker();
		const visitor = yield* httpVisitor(host.baseUrl);
		return { ...(yield* openApp({ host, route: "/account", visitor })), mail, visitor, worker };
	},
	inspect: ({ history, view }) => ({ route: history.location.pathname, text: view.container.textContent }),
	name: "links in the emails",
	stages: [],
	verbs: (engine, story) => {
		const screen = uiScreenVerbs(engine, story.tell);
		const visits = Effect.fn("EmailedLinks.visits")(function* (address: string) {
			yield* act(Effect.sync(() => engine.history.push(address)));
			yield* screen.settle();
		});
		return {
			...screen,
			asksForPasswordReset: Effect.fn("EmailedLinks.asksForPasswordReset")(function* () {
				story.tell("alice asks for a password reset email");
				yield* engine.visitor.request("/api/auth/request-password-reset", {
					body: JSON.stringify({ email: "alice@app.test" }),
					headers: { "content-type": "application/json" },
					method: "POST",
				});
			}),
			opensEmailedLink: Effect.fn("EmailedLinks.opensEmailedLink")(function* () {
				story.tell("the link in the email is opened");
				yield* engine.worker.finishesJobs();
				const { pathname, search } = new URL(yield* emailLink(yield* engine.mail.nextEmail));
				const link = `${pathname}${search}`;
				const answer = pathname.startsWith("/api/") ? yield* engine.visitor.request(link) : undefined;
				const next = answer?.headers.get("location") ?? link;
				yield* visits(next);
				return next;
			}),
			visits,
		};
	},
});
