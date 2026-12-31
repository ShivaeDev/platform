import type { BetterAuthOptions } from "better-auth";
import { Effect, Predicate } from "effect";
import { redact } from "@shivaedev/errors/redact.ts";
import type { PolicyRuntime } from "#server/better-auth/adapters/hookRuntime.ts";

type Levels = "debug" | "error" | "info" | "warn";

const EXCHANGE_FAILED = "Failed to validate authorization code";
const LOGS = { debug: Effect.logDebug, error: Effect.logWarning, info: Effect.logInfo, warn: Effect.logWarning } as const;

// Better Auth calls a wrong password or a stale tab an error too, and those are ordinary. A provider that turns the app itself away is not: nobody can sign in with it.
function lineOf(level: Levels, message: string, details: readonly unknown[]) {
	const [reason] = details;
	const usedTwice = Predicate.isReadonlyObject(reason) && reason.error === "invalid_grant";
	return message === EXCHANGE_FAILED && !usedTwice
		? Effect.logError("A sign-in provider refused the app or did not answer", ...details.map((detail) => redact(detail)))
		: LOGS[level](`Better Auth: ${message}`, ...details.map((detail) => redact(detail)));
}

export function libraryLog(options: BetterAuthOptions["logger"], { logs }: Pick<PolicyRuntime, "logs">): BetterAuthOptions["logger"] {
	return { log: (level, message, ...details: unknown[]) => logs(lineOf(level, message, details)), ...options };
}
