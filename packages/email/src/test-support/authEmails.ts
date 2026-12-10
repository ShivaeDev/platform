import { Config, ConfigProvider, Effect, Layer, Schema } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { emailLink } from "@shivaedev/test-kits/email/link.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { authEmailJobs } from "#authEmailJobs.ts";
import type { AuthEmailKind } from "#server/authEmailCopy.ts";
import type { AuthEmailQueueOptions } from "#server/authEmailQueue.ts";
import { APP_ORIGIN, authEmailHost } from "#test/authEmailHost.ts";
import { postgres, testDatabase } from "#test/fixture.ts";

interface AuthEmailEngine {
	approvalToken?: string | undefined;
	env: Record<string, string>;
	headers: Headers;
	host?: Effect.Success<ReturnType<typeof authEmailHost>>;
	options: Pick<AuthEmailQueueOptions, "copy" | "layout">;
	process: Layer.Layer<never>;
	startup: string;
}

const Refusal = Schema.Struct({ code: Schema.String });

function started(engine: AuthEmailEngine) {
	if (engine.host === undefined) {
		throw new Error("The auth email host has not started");
	}
	return engine.host;
}

function send(engine: AuthEmailEngine, kind: AuthEmailKind): Promise<Response> {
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
		case "ConfirmNewAddress":
			if (engine.approvalToken === undefined) {
				throw new Error("Alice has no email change to approve");
			}
			return fetch(`${baseUrl}/api/auth/verify-email?${new URLSearchParams({ token: engine.approvalToken })}`, { redirect: "manual" });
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

export const authEmails = storyKit({
	after: {
		configured: Effect.fnUntraced(function* (engine: AuthEmailEngine) {
			yield* authEmailHost(engine.options, engine.env).pipe(
				Effect.provide(engine.process),
				Effect.tap((host) =>
					Effect.sync(() => {
						engine.host = host;
					}),
				),
				Effect.catchIf(
					(error) => error instanceof Config.ConfigError,
					(error) =>
						Effect.sync(() => {
							engine.startup = `configuration failed: ${error.message}`;
						}),
				),
			);
		}),
	},
	around: withIsolatedDatabase,
	clock: "test",
	create: (): AuthEmailEngine => ({
		env: { "PUBLIC_URL": APP_ORIGIN },
		headers: new Headers(),
		options: {},
		process: Layer.empty,
		startup: "ready",
	}),
	inspect: () => ({}),
	layer: postgres,
	name: "auth emails queued through the email worker",
	runIf: testDatabase,
	stages: ["configured", "account", "approval", "queue"],
	verbs: (engine, story) => ({
		nextEmail: () =>
			Effect.gen(function* () {
				const { jobs, mail } = started(engine);
				yield* jobs.runUntilIdle();
				const email = yield* mail.nextEmail;
				const { from, html, subject, text, to } = email;
				const link = yield* emailLink(email);
				const url = new URL(link);
				return { address: `${url.origin}${url.pathname}`, from, html, link, subject, text, to, token: url.searchParams.get("token") !== null };
			}),
		request: (kind: AuthEmailKind) => {
			story.tell(`alice requests ${kind}`);
			return Effect.promise(() => send(engine, kind)).pipe(Effect.flatMap(answer));
		},
		startup: () => Effect.succeed(engine.startup),
	}),
});

export function aliceAccount(verified: boolean) {
	return authEmails.trait("account", `alice has ${verified ? "a verified" : "an unverified"} account and is signed in`, (engine) =>
		Effect.promise(async () => {
			const { internalAdapter, password, test } = await started(engine).auth.$context;
			const user = await test.saveUser(test.createUser({ email: "alice@example.test", emailVerified: verified, name: "alice" }));
			// Identity checks the current password before an email change, so Alice signs in with one.
			const hash = await password.hash(ALICE_PASSWORD);
			await internalAdapter.createAccount({ accountId: user.id, password: hash, providerId: "credential", userId: user.id });
			engine.headers = (await test.login({ userId: user.id })).headers;
		}),
	);
}

export const approvalRequested = authEmails.trait(
	"approval",
	"alice asked to change her address to alice-new@example.test and received the approval email",
	(engine) =>
		Effect.gen(function* () {
			const response = yield* Effect.promise(() => send(engine, "ApproveEmailChange"));
			yield* answer(response);
			const { jobs, mail } = started(engine);
			yield* jobs.runUntilIdle();
			const approval = new URL(yield* emailLink(yield* mail.nextEmail));
			engine.approvalToken = approval.searchParams.get("token") ?? undefined;
		}),
);

export const resetCopy = authEmails.trait("configured", "the app writes its own password reset copy", (engine) => {
	engine.options = {
		...engine.options,
		copy: {
			ResetPassword: () => ({ action: "Choose a password", lines: ["Pick a new Example password."], subject: "Reset your Example password" }),
		},
	};
});

export const brandedLayout = authEmails.trait(
	"configured",
	'the app wraps its emails in an Example header and button layout, and its confirmation copy greets "<b>Alice</b>" with a quoted "Confirm" label',
	(engine) => {
		engine.options = {
			...engine.options,
			copy: {
				ConfirmAccount: () => ({
					action: 'Say "Confirm"',
					lines: ["Welcome, <b>Alice</b> & Bob's friends."],
					subject: "Confirm <your> Example account",
				}),
			},
			layout: ({ action, body, footer, subject }) =>
				[
					`<html><head><title>${subject}</title></head><body>`,
					'<header style="color: #b45309">Example</header>',
					body,
					`<a class="button" style="background: #b45309" href="${action.href}">${action.label}</a>`,
					footer === undefined ? "<footer>No footer</footer>" : `<footer>${footer}</footer>`,
					"</body></html>",
				].join(""),
		};
	},
);

export const queueUnavailable = authEmails.trait("queue", "the auth email queue refuses the next job", (engine) =>
	started(engine).jobs.failNextSend(authEmailJobs),
);

export function deployedWithoutPublicUrl(nodeEnvironment: string | undefined) {
	return authEmails.trait(
		"configured",
		`a process ${nodeEnvironment === undefined ? "without NODE_ENV" : `with NODE_ENV=${nodeEnvironment}`} runs the host without PUBLIC_URL`,
		(engine) => {
			engine.process = Layer.succeed(
				ProcessConfigProvider,
				ConfigProvider.fromUnknown(nodeEnvironment === undefined ? {} : { "NODE_ENV": nodeEnvironment }),
			);
			engine.env = {};
		},
	);
}

export function production(publicUrl?: string) {
	return authEmails.trait(
		"configured",
		`the host runs in production ${publicUrl === undefined ? "without PUBLIC_URL" : `with PUBLIC_URL ${publicUrl}`}`,
		(engine) => {
			engine.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "production" }));
			engine.env = publicUrl === undefined ? {} : { "PUBLIC_URL": publicUrl };
		},
	);
}
