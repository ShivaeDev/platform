import type { BetterAuthOptions } from "better-auth";
import { Effect, Option, Redacted, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { countAttempt, forgetAttempts } from "@shivaedev/rate-limit/rateLimit.ts";
import { receivesNoMail } from "#receivesNoMail.ts";
import type { hookRuntime } from "#server/better-auth/adapters/hookRuntime.ts";
import { newAddressKey } from "#server/better-auth/adapters/newAddressLimit.ts";
import type { AuthEmail, BetterAuthEmails } from "#server/better-auth/emails.ts";
import { readEmailToken } from "#server/better-auth/emailToken.ts";

type Outgoing = { [TKind in AuthEmail["_tag"]]: Omit<Extract<AuthEmail, { readonly _tag: TKind }>, "url"> }[AuthEmail["_tag"]];

const SignUp = Schema.Struct({ "callbackURL": Schema.optionalKey(Schema.String) });

function continuation(url: string) {
	return new URL(url).searchParams.get("callbackURL");
}

export function waitFor(emails: Pick<BetterAuthEmails, "window" | "windows"> | undefined, kind: AuthEmail["_tag"]) {
	return emails?.windows?.[kind] ?? emails?.window ?? "1 minute";
}

// The ask for a new address is counted before it gets here, so its mails only need to be told apart by the address.
function countedAs(message: Outgoing) {
	return `identity:email:${JSON.stringify([message.user.id, message._tag, ...("newEmail" in message ? [message.newEmail] : [])])}`;
}

function forgetAsk(message: Outgoing) {
	return Effect.andThen(forgetAttempts(countedAs(message)), forgetAttempts(newAddressKey(message.user.id)));
}

export const emailOptions = Effect.fnUntraced(function* <TOptions extends BetterAuthOptions, R>(
	options: TOptions,
	emails: BetterAuthEmails<R> | undefined,
	runtime: Effect.Success<ReturnType<typeof hookRuntime<R>>>,
) {
	if (emails === undefined) {
		return options;
	}
	const { routes, deliver } = emails;
	const sql = yield* SqlClient.SqlClient;
	function send(message: Outgoing, request?: Request, callback?: string | null) {
		if (receivesNoMail(message.user.email)) {
			return Promise.resolve();
		}
		const url = new URL(routes[message._tag]);
		if (callback && URL.parse(callback, url.origin)?.origin === url.origin) {
			// Two of the mails end in a sign-in, and every page on the way there calls the wanted one `returnTo`.
			url.searchParams.set(message._tag === "AccountAlreadyExists" || message._tag === "ResetPassword" ? "returnTo" : "callbackURL", callback);
		}
		if ("token" in message) {
			url.searchParams.set("token", Redacted.value(message.token));
		}
		return runtime.runHook(
			() =>
				countAttempt({
					key: countedAs(message),
					per: 1,
					window: waitFor(emails, message._tag),
				}).pipe(
					Effect.as(true),
					Effect.catchTag("TooManyRequests", () => Effect.succeed(false)),
					Effect.orDie,
					Effect.flatMap((allowed) =>
						allowed
							? deliver({ ...message, url: Redacted.make(url.href) }).pipe(Effect.tapError(() => Effect.orDie(forgetAsk(message))))
							: Effect.void,
					),
					Effect.provideService(SqlClient.SqlClient, sql),
				),
			request?.signal,
		);
	}
	return {
		...options,
		emailAndPassword: {
			...options.emailAndPassword,
			enabled: options.emailAndPassword?.enabled ?? false,
			onExistingUserSignUp: async ({ user }, request) =>
				send(
					{ _tag: "AccountAlreadyExists", user },
					request,
					request === undefined ? undefined : Schema.decodeUnknownSync(SignUp)(await request.json()).callbackURL,
				),
			sendResetPassword: ({ user, token, url }, request) =>
				send({ _tag: "ResetPassword", token: Redacted.make(token), user }, request, continuation(url)),
		},
		emailVerification: {
			...options.emailVerification,
			sendVerificationEmail: ({ user, token, url }, request) => {
				const { updateTo } = Option.getOrThrow(readEmailToken(token));
				return send(
					updateTo === undefined
						? { _tag: "ConfirmAccount", token: Redacted.make(token), user }
						: { _tag: "ConfirmNewAddress", newEmail: updateTo, token: Redacted.make(token), user },
					request,
					continuation(url),
				);
			},
		},
		user: {
			...options.user,
			changeEmail: {
				...options.user?.changeEmail,
				enabled: options.user?.changeEmail?.enabled ?? false,
				sendChangeEmailConfirmation: ({ user, newEmail, token, url }, request) =>
					send({ _tag: "ApproveEmailChange", newEmail, token: Redacted.make(token), user }, request, continuation(url)),
			},
		},
	} satisfies BetterAuthOptions;
});
