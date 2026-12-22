import { Config, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { postgresStore } from "@shivaedev/rate-limit/adapters/postgresStore.ts";
import { allowedAccounts } from "#server/better-auth/allowedAccounts.ts";
import type { AuthEmail } from "#server/better-auth/emails.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { gitHub } from "#test/app/gitHub.ts";
import { startHost } from "#test/app/host.ts";
import { type HookBehaviour, membersOnly } from "#test/app/membership.ts";
import { gitHubId } from "#test/app/people.ts";
import type { State } from "#test/app/state.ts";
import { app, configured } from "#test/app/story.ts";

export function githubEntries(...names: string[]) {
	return names.map((name) => `github:${gitHubId(name)}`).join(",");
}

function nameIn({ accounts }: State) {
	return (userId: string) => [...accounts].find(([, { user }]) => user.id === userId)?.[0] ?? userId;
}

export function allowedList(entries: string) {
	return app.trait("configured", `AUTH_ALLOWED_ACCOUNTS is ${JSON.stringify(entries)}`, ({ holds, settings }) => {
		settings.env.AUTH_ALLOWED_ACCOUNTS = entries;
		const accounts = Config.mapEffect(allowedAccounts, (listed) => Effect.as(holds.passes("the allowed list"), listed));
		settings.mount = { ...settings.mount, signIn: { accounts } };
	});
}

export const gitHubAnswers = app.trait("configured", "GitHub knows everyone and asks for their consent", function* (state) {
	state.gitHub = yield* gitHub;
});

export function onlyMembersSignIn(members: readonly string[], behaviour: HookBehaviour = {}) {
	return app.trait("configured", `the app's own Effect lets ${members.join(" and ")} sign in ${JSON.stringify(behaviour)}`, (state) => {
		const { settings } = state;
		settings.members = members;
		settings.mount = { ...settings.mount, databaseHooks: membersOnly(nameIn(state), state.holds, behaviour).signIn };
	});
}

function nativeSessionHook({ settings }: State, answer: (userId: string) => false | { data: { userId: string | undefined } } | undefined) {
	settings.options = {
		...settings.options,
		databaseHooks: { session: { create: { before: ({ userId }) => Promise.resolve(answer(userId)) } } },
	};
}

export function nativeHookRefuses(name: string) {
	return app.trait("configured", `the app's native Better Auth hook refuses ${name}`, (state) => {
		nativeSessionHook(state, (userId) => (nameIn(state)(userId) === name ? false : undefined));
	});
}

export function nativeHookHandsSessionsTo(name: string) {
	return app.trait("configured", `the app's native Better Auth hook hands every session to ${name}`, (state) => {
		nativeSessionHook(state, () => ({ data: { userId: state.accounts.get(name)?.user.id } }));
	});
}

export const usersAreRenamed = configured(
	"a native hook and the app's Effect both rename a new user, except that the Effect keeps erin",
	(settings) => {
		settings.options = {
			...settings.options,
			databaseHooks: { user: { create: { before: ({ name }) => Promise.resolve({ data: { name: `native ${name}` } }) } } },
		};
		settings.mount = {
			...settings.mount,
			databaseHooks: {
				user: {
					create: {
						after: ({ name }) => Effect.logInfo("The app saw a new user").pipe(Effect.annotateLogs({ name })),
						before: (user) => Effect.succeed(user.name === "native erin" ? true : { data: { ...user, name: `${user.name} welcomed` } }),
					},
				},
			},
		};
	},
);

export function roleSeedFailsFor(name: string) {
	return app.trait("configured", `the app cannot store the starting role of ${name}`, (state) => {
		function onSignIn(userId: string) {
			return nameIn(state)(userId) === name ? Effect.fail("Role storage is unavailable: password=opensesame") : Effect.void;
		}
		state.settings.mount = { ...state.settings.mount, roleSeed: Effect.succeed({ onSignIn }) };
	});
}

const EMAIL_PAGE = "https://app.example.test/open-the-email";
const routes: Readonly<Record<AuthEmail["_tag"], string>> = {
	AccountAlreadyExists: EMAIL_PAGE,
	ApproveEmailChange: EMAIL_PAGE,
	ConfirmAccount: EMAIL_PAGE,
	ConfirmNewAddress: EMAIL_PAGE,
	ResetPassword: EMAIL_PAGE,
};

export const mailIsDown = configured("the app confirms new accounts by email, and its mail service is down", (settings) => {
	const refused = Effect.fail({ code: "MAIL_UNAVAILABLE", message: "Mail is unavailable" });
	settings.options = { ...settings.options, emailVerification: { sendOnSignUp: true } };
	settings.mount = { ...settings.mount, emails: { deliver: () => refused, routes } };
});

export const signUpsStayOut = configured("a sign-up by email signs nobody in", (settings) => {
	settings.options = { ...settings.options, emailAndPassword: { autoSignIn: false, enabled: true } };
});

export const passwordResets = app.trait(
	"configured",
	"the app keeps a native reset callback, and its own Effect lets only members finish",
	(state) => {
		const { holds, resets, settings } = state;
		const { admits } = membersOnly(nameIn(state), holds, {});
		settings.options = {
			...settings.options,
			emailAndPassword: {
				enabled: true,
				onPasswordReset: ({ user }) => {
					resets.steps.push(`native ${user.name}`);
					return Promise.resolve();
				},
				sendResetPassword: ({ token, user }) => {
					resets.tokens.set(user.name, token);
					return Promise.resolve();
				},
			},
		};
		settings.mount = {
			...settings.mount,
			onPasswordReset: ({ user }) =>
				Effect.sync(() => resets.steps.push(`effect ${user.name}`)).pipe(
					Effect.andThen(holds.passes("the app's reset hook")),
					Effect.andThen(admits(user.id)),
				),
		};
	},
);

export const twoSignInsPerMinute = configured(
	"a visitor may try to sign in twice a minute, although the app's own options switch limits off",
	(settings) => {
		settings.env.AUTH_RATE_LIMIT_ENABLED = undefined;
		settings.options = { ...settings.options, rateLimit: { customRules: { "/sign-in/email": { max: 2, window: 60 } }, enabled: false } };
	},
);

export const proxyNamesVisitors = configured("the host trusts the proxy at 127.0.0.1, which names each visitor in X-Real-IP", (settings) => {
	Object.assign(settings.env, { "AUTH_CLIENT_IP_HEADER": "x-real-ip", "TRUSTED_PROXY": "127.0.0.1" });
});

export const sharedLimits = [
	configured("the host keeps its limits in PostgreSQL", (settings) => {
		settings.store = postgresStore;
	}),
	app.trait("listening", "a second server of the same app runs beside the first", function* (state) {
		state.secondHost = yield* startHost(state.settings);
	}),
];

export const limitStorageIsGone = app.trait("listening", "the table that keeps the limits is gone", () =>
	Effect.flatMap(SqlClient.SqlClient, (sql) => sql`drop table rate_limit_windows`),
);

export function bodyLimit(bytes: number) {
	return configured(`the host accepts bodies of ${bytes} bytes`, (settings) => {
		settings.maxBodySize = bytes;
	});
}

// More people than the revocation reads in one page.
export function strangersWithSessions(count: number) {
	return app.trait("accounts", `${count} people whom no list names hold a session`, () =>
		Effect.flatMap(authTestDatabase, (storage) => storage.strangersWithSessions(count)),
	);
}
