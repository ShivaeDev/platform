import type { BetterAuthPlugin, GenericEndpointContext } from "better-auth";
import { createAuthEndpoint, formCsrfMiddleware, getIP } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { signJWT, verifyJWT } from "better-auth/crypto";
import { Clock, Duration, Effect, Option, Redacted, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { isSqlError, type SqlError } from "effect/sql/SqlError";
import { runtimeMode } from "@shivaedev/environment/deployment.ts";
import { ASK_CODE_PATH, AskCode, type CodeTicket, MORE_CODES_PATH, USE_CODE_PATH, UseCode } from "#mailedCode.ts";
import { endAddressChanges } from "#server/better-auth/adapters/confirmNewAddress.ts";
import { handToOwner, isPassword } from "#server/better-auth/adapters/handToOwner.ts";
import { broken, type HookFailure, type hookRuntime } from "#server/better-auth/adapters/hookRuntime.ts";
import type { BetterAuthEmails } from "#server/better-auth/emails.ts";
import { codeRefusals, countCode, issueCode, MAILS_CODES, sendsLink, takeCode, tryCode } from "#server/better-auth/signInCode.ts";
import type { tables } from "#server/better-auth/tables.ts";

interface CodeSettings<R> {
	readonly emails: BetterAuthEmails<R>;
	readonly endAccess: (userId: string, signal: AbortSignal | undefined) => Promise<void>;
	readonly names: ReturnType<typeof tables>;
	readonly runHook: Effect.Success<ReturnType<typeof hookRuntime<R>>>["runHook"];
	readonly signUp: boolean;
}

const LONGER_THAN_QUEUEING_A_MAIL = Duration.millis(300);
const hidesWhoGetsMail = Effect.sleep(LONGER_THAN_QUEUEING_A_MAIL).pipe(Effect.provideService(Clock.Clock, Clock.Clock.defaultValue()));

const MoreCodes = Schema.Struct({ codesFor: Schema.String });
const LinkQuery = Schema.Struct({ token: Schema.String });

function wasHereCookie({ context }: GenericEndpointContext) {
	return context.createAuthCookie("code_was_here", { maxAge: Duration.toSeconds("365 days") });
}

function rememberHere(ctx: GenericEndpointContext, whom: string) {
	const { attributes, name } = wasHereCookie(ctx);
	return ctx.setSignedCookie(name, whom, ctx.context.secret, attributes);
}

export const mailedCodes = Effect.fnUntraced(function* <R>({ emails: { deliver, routes }, endAccess, names, runHook, signUp }: CodeSettings<R>) {
	const sql = yield* SqlClient.SqlClient;
	const testsAllDay = (yield* runtimeMode) === "development";

	function run<A>({ request }: Pick<GenericEndpointContext, "request">, effect: Effect.Effect<A, HookFailure | SqlError, R | SqlClient.SqlClient>) {
		return runHook(() => effect.pipe(Effect.catchIf(isSqlError, Effect.die)), request?.signal);
	}

	const ask = createAuthEndpoint(
		ASK_CODE_PATH,
		{ body: Schema.toStandardSchemaV1(AskCode), method: "POST", use: [formCsrfMiddleware] },
		async (ctx) => {
			const { email } = ctx.body;
			const known = await ctx.context.internalAdapter.findUserByEmail(email);
			const network = ctx.request && getIP(ctx.request, ctx.context.options);
			const whom = known?.user.id ?? email;
			const wasHere = (await ctx.getSignedCookie(wasHereCookie(ctx).name, ctx.context.secret)) === whom;
			const token = await signJWT({ codesFor: whom } satisfies typeof MoreCodes.Type, ctx.context.secret, Duration.toSeconds("1 day"));
			const url = Redacted.make(`${ctx.context.baseURL}${MORE_CODES_PATH}?token=${token}`);
			const [ticket] = await run(
				ctx,
				Effect.gen(function* () {
					const { isLast } = testsAllDay ? { isLast: false } : yield* countCode(email, network, wasHere);
					const issued = yield* issueCode(names, email);
					// Without an account there is a code and no mail, so a wrong try is answered alike for every address.
					if (known !== null || signUp) {
						yield* broken(deliver({ _tag: "SignInCode", code: issued.code, user: { email } }));
						if (isLast && (yield* sendsLink(email))) {
							yield* broken(deliver({ _tag: "MoreCodes", url, user: { email } }));
						}
					}
					return issued.ticket;
				}).pipe(sql.withTransaction, (issue) => Effect.all([issue, signUp ? Effect.void : hidesWhoGetsMail], { concurrency: "unbounded" })),
			);
			return ctx.json({ ticket } satisfies typeof CodeTicket.Type);
		},
	);

	const use = createAuthEndpoint(
		USE_CODE_PATH,
		{ body: Schema.toStandardSchemaV1(UseCode), method: "POST", use: [formCsrfMiddleware] },
		async (ctx) => {
			const { internalAdapter } = ctx.context;
			const { email, name, ticket } = ctx.body;
			await run(ctx, tryCode(names, ctx.body));
			const known = await internalAdapter.findUserByEmail(email, { includeAccounts: true });
			if (known === null && !signUp) {
				return run(ctx, Effect.fail(codeRefusals.wrong));
			}
			const person = known ?? name;
			if (person === undefined) {
				return run(ctx, Effect.fail(codeRefusals.unnamed));
			}
			await run(ctx, takeCode(names, ticket));
			const found =
				typeof person === "string"
					? await internalAdapter.createUser({ email, emailVerified: true, name: person }, { method: "email-otp" })
					: person.user;
			// An old app let a click on a link confirm an address for whoever made the account, and a password is from that time.
			const mayBeTaken = !found.emailVerified || known?.accounts.some(isPassword) === true;
			if (mayBeTaken) {
				await endAddressChanges(ctx, found.id);
				await endAccess(found.id, ctx.request?.signal);
			}
			const user = mayBeTaken ? await handToOwner(ctx.context, found.id, "code") : found;
			const session = await internalAdapter.createSession(user.id);
			await setSessionCookie(ctx, { session, user });
			await rememberHere(ctx, user.id);
			return ctx.json({});
		},
	);

	const more = createAuthEndpoint(MORE_CODES_PATH, { method: "GET", query: Schema.toStandardSchemaV1(LinkQuery) }, async (ctx) => {
		const opened = Schema.decodeUnknownOption(MoreCodes)(await verifyJWT(ctx.query.token, ctx.context.secret));
		if (Option.isSome(opened)) {
			await rememberHere(ctx, opened.value.codesFor);
		}
		throw ctx.redirect(routes.AccountAlreadyExists);
	});

	return { endpoints: { askSignInCode: ask, moreSignInCodes: more, signInWithCode: use }, id: MAILS_CODES } satisfies BetterAuthPlugin;
});
