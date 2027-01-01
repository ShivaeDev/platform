import { ConfigProvider, Duration, Effect, Layer, Schema } from "effect";
import { TestClock } from "effect/testing";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { ASK_CODE_PATH } from "@shivaedev/identity/mailedCode.ts";
import { emailLink } from "@shivaedev/test-kits/email/link.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { authEmailJobs } from "#authEmailJobs.ts";
import type { AuthEmailKind } from "#server/authEmailCopy.ts";
import { type AuthEmailHostOptions, authEmailHost } from "#test/authEmailHost.ts";
import { postgres, testDatabase } from "#test/fixture.ts";

interface AuthEmailEngine {
	headers: Headers;
	host?: Effect.Success<ReturnType<typeof authEmailHost>>;
	options: AuthEmailHostOptions;
	process: Layer.Layer<never>;
}

type Requested = Exclude<AuthEmailKind, "ConfirmNewAddress" | "MoreCodes" | "SignInCode">;

const Refusal = Schema.Struct({ code: Schema.String });

function started(engine: AuthEmailEngine) {
	if (engine.host === undefined) {
		throw new Error("The auth email host has not started");
	}
	return engine.host;
}

function send(engine: AuthEmailEngine, kind: Requested): Promise<Response> {
	const { baseUrl } = started(engine);
	const email = "alice@example.test";
	function post(path: string, body: object, headers: HeadersInit = {}) {
		return fetch(`${baseUrl}/api/auth/${path}`, {
			body: JSON.stringify(body),
			headers: { ...Object.fromEntries(new Headers(headers)), "content-type": "application/json", origin: baseUrl },
			method: "POST",
		});
	}
	switch (kind) {
		case "ConfirmAccount":
			return post("send-verification-email", { email });
		case "ResetPassword":
			return post("request-password-reset", { email });
		case "AccountAlreadyExists":
			return post("sign-up/email", { email, name: "alice", password: "unused-signup-password" });
		case "ApproveEmailChange":
			return post("change-email", { newEmail: "alice-new@example.test", password: ALICE_PASSWORD }, engine.headers);
	}
}

function answer(response: Response) {
	return Effect.promise(async () => {
		if (response.ok) {
			await response.text();
			return "accepted";
		}
		return `refused: ${Schema.decodeUnknownSync(Refusal)(await response.json()).code}`;
	});
}

const ALICE_PASSWORD = "alice-current-password";

function asksForCode(baseUrl: string) {
	return Effect.promise(() =>
		fetch(`${baseUrl}/api/auth${ASK_CODE_PATH}`, {
			body: JSON.stringify({ email: "alice@example.test" }),
			headers: { "content-type": "application/json", origin: baseUrl },
			method: "POST",
		}),
	);
}

export const authEmails = storyKit({
	after: {
		configured: Effect.fnUntraced(function* (engine: AuthEmailEngine) {
			yield* authEmailHost(engine.options).pipe(
				Effect.provide(engine.process),
				Effect.tap((host) =>
					Effect.sync(() => {
						engine.host = host;
					}),
				),
			);
		}),
	},
	around: withIsolatedDatabase,
	clock: "test",
	create: (): AuthEmailEngine => ({
		headers: new Headers(),
		options: {},
		process: Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "production" })),
	}),
	inspect: () => ({}),
	layer: postgres,
	name: "auth emails queued through the email worker",
	runIf: testDatabase,
	stages: ["configured", "account", "queue"],
	verbs: (engine, story) => ({
		codeEmail: () =>
			Effect.gen(function* () {
				const { baseUrl, jobs, mail } = started(engine);
				story.tell("alice asks for a code");
				yield* asksForCode(baseUrl);
				yield* jobs.runUntilIdle();
				const email = yield* mail.nextEmail;
				const code = email.subject.slice(0, 6);
				function withoutCode(text: string) {
					return text.replaceAll(code, "<code>");
				}
				return { html: withoutCode(email.html), subject: withoutCode(email.subject), text: withoutCode(email.text), to: email.to };
			}),
		emailsSent: () =>
			Effect.gen(function* () {
				const { jobs, mail } = started(engine);
				yield* jobs.runUntilIdle();
				return (yield* mail.emails()).length;
			}),
		nextEmail: () =>
			Effect.gen(function* () {
				const { jobs, mail } = started(engine);
				yield* jobs.runUntilIdle();
				const email = yield* mail.nextEmail;
				const { from, html, subject, text, to } = email;
				const link = yield* emailLink(email);
				const url = new URL(link);
				return { address: `${url.origin}${url.pathname}`, from, html, link, subject, text, to, token: url.searchParams.get("token") };
			}),
		opensLink: ({ subject, token }: { readonly subject: string; readonly token: string | null }) => {
			story.tell(`the page that alice opens from "${subject}" confirms its token`);
			return Effect.promise(() => fetch(`${started(engine).baseUrl}/api/auth/verify-email?token=${token}`, { headers: engine.headers })).pipe(
				Effect.flatMap(answer),
			);
		},
		request: (kind: Requested) => {
			story.tell(`alice requests ${kind}`);
			return Effect.promise(() => send(engine, kind)).pipe(Effect.flatMap(answer));
		},
		tenthCodeEmails: () =>
			Effect.gen(function* () {
				const { baseUrl, jobs, mail } = started(engine);
				story.tell("alice asks for ten codes");
				yield* Effect.replicateEffect(asksForCode(baseUrl), 10, { discard: true });
				yield* jobs.runUntilIdle();
				const more = (yield* mail.emails()).filter(({ subject }) => subject.startsWith("More"));
				return more.map(({ subject, text, to }) => ({ link: new URL(/https?:\S+/u.exec(text)?.[0] ?? "about:blank").pathname, subject, to }));
			}),
		timePasses: (duration: Duration.Input) => {
			story.tell(`${Duration.format(Duration.fromInputUnsafe(duration))} pass`);
			return TestClock.adjust(duration);
		},
	}),
});

export const aliceAccount = authEmails.trait("account", "alice has an unverified account and is signed in", (engine) =>
	Effect.promise(async () => {
		const { internalAdapter, password, test } = await started(engine).auth.$context;
		const user = await test.saveUser(test.createUser({ email: "alice@example.test", emailVerified: false, name: "alice" }));
		// Identity checks the current password before an email change, so Alice signs in with one.
		const hash = await password.hash(ALICE_PASSWORD);
		await internalAdapter.createAccount({ accountId: user.id, password: hash, providerId: "credential", userId: user.id });
		engine.headers = (await test.login({ userId: user.id })).headers;
	}),
);

export const signsInWithCodes = authEmails.trait("configured", "people sign in with a code", (engine) => {
	engine.options = { codes: true };
});

export const ownResetCopy = authEmails.trait("configured", "the app writes its own password reset copy, without a footer", (engine) => {
	engine.options = {
		copy: {
			ResetPassword: () => ({ action: "Choose a password", lines: ["Pick a new Example password."], subject: "Reset your Example password" }),
		},
	};
});

export const branded = authEmails.trait(
	"configured",
	'the app greets "<b>Alice</b>" in its confirmation and sends a second reset email a second after the first',
	(engine) => {
		engine.options = {
			copy: {
				ConfirmAccount: () => ({
					action: 'Say "Confirm"',
					lines: ["Welcome, <b>Alice</b> & Bob's friends."],
					subject: "Confirm <your> Example account",
				}),
			},
			windows: { ResetPassword: "1 second" },
		};
	},
);

export const queueUnavailable = authEmails.trait("queue", "the auth email queue refuses the next job", (engine) =>
	started(engine).jobs.failNextSend(authEmailJobs),
);
