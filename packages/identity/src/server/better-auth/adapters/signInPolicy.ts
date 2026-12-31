import type { BetterAuthOptions, ValidateUserInfoResult, ValidateUserInfoSource } from "better-auth";
import { APIError } from "better-auth/api";
import { Effect, Exit } from "effect";
import { authRefusals } from "#authRefusal.ts";
import type { PolicyRuntime } from "#server/better-auth/adapters/hookRuntime.ts";
import type { SignInGate } from "#server/better-auth/signInGate.ts";

type ValidateUserInfo = NonNullable<NonNullable<BetterAuthOptions["user"]>["validateUserInfo"]>;

const REFUSED_MESSAGE = "This account may not sign in";
const UNAVAILABLE_MESSAGE = "Sign-in is temporarily unavailable";
const refused: ValidateUserInfoResult = { error: authRefusals.signInRefused.wire, errorDescription: REFUSED_MESSAGE };
const unavailable: ValidateUserInfoResult = { error: authRefusals.signInUnavailable.wire, errorDescription: UNAVAILABLE_MESSAGE };

function logged<A, E>(effect: Effect.Effect<A, E>) {
	return Effect.tapCause(effect, (cause) => Effect.logError("Sign-in policy check failed", cause));
}

async function signingInAccount(
	source: ValidateUserInfoSource,
	providers: readonly { readonly accountSubject: (context: { profile: object; tokens: object }) => unknown; readonly id: string }[],
) {
	const profile = source.oauth?.profile;
	const provider = providers.find(({ id }) => id === source.oauth?.providerId);
	if (source.method !== "oauth" || profile === undefined || provider === undefined) {
		return undefined;
	}
	const subject = await provider.accountSubject({ profile, tokens: {} });
	return typeof subject === "string" || typeof subject === "number" ? { accountId: String(subject), providerId: provider.id } : undefined;
}

// Refuses a new account before it is stored, and everybody else before they get a session.
export function signInPolicy(gate: SignInGate, runtime: PolicyRuntime, own: ValidateUserInfo | undefined) {
	const validateUserInfo: ValidateUserInfo = async (data, endpoint) => {
		const answer = await own?.(data, endpoint);
		if (answer !== undefined || data.source.action !== "create-user") {
			return answer;
		}
		const account = await signingInAccount(data.source, endpoint.context.socialProviders).catch(() => undefined);
		if (account === undefined) {
			return refused;
		}
		const exit = await runtime.exitOf(logged(gate.admits([account])), endpoint.request?.signal);
		if (Exit.isFailure(exit)) {
			return unavailable;
		}
		return exit.value ? undefined : refused;
	};
	const hooks: BetterAuthOptions["databaseHooks"] = {
		session: {
			create: {
				before: async ({ userId }, endpoint) => {
					const exit = await runtime.exitOf(logged(gate.admitsUser(userId)), endpoint?.request?.signal);
					if (Exit.isFailure(exit)) {
						throw new APIError("SERVICE_UNAVAILABLE", { code: unavailable.error, message: UNAVAILABLE_MESSAGE });
					}
					if (!exit.value) {
						throw new APIError("FORBIDDEN", { code: refused.error, message: REFUSED_MESSAGE });
					}
				},
			},
		},
	};
	return { hooks, validateUserInfo };
}
