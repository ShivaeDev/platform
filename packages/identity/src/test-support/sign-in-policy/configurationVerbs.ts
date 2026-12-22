import { Cause, Config, Effect, Exit } from "effect";
import type { PolicyHost, policyHost } from "#test/sign-in-policy/host.ts";

interface ConfigurationEngine {
	readonly env: Record<string, string>;
	readonly host: { current?: PolicyHost };
}

export function configurationVerbs(engine: ConfigurationEngine, start: () => ReturnType<typeof policyHost>, tell: (message: string) => void) {
	return {
		configureAccounts: (entries: string) =>
			Effect.sync(() => {
				tell(`the operator sets AUTH_ALLOWED_ACCOUNTS to ${JSON.stringify(entries)}`);
				engine.env.AUTH_ALLOWED_ACCOUNTS = entries;
			}),
		restart: () =>
			Effect.gen(function* () {
				tell("the application restarts with the current configuration");
				const restarted = yield* Effect.exit(start());
				if (Exit.isSuccess(restarted)) {
					engine.host.current = restarted.value;
					return "started";
				}
				const error = Cause.findErrorOption(restarted.cause);
				return error._tag === "Some" && error.value instanceof Config.ConfigError
					? `refused to start: ${error.value.message.replaceAll(/\s+/gu, " ")}`
					: `crashed: ${Cause.pretty(restarted.cause)}`;
			}),
	};
}
