import { Config, Effect, Option, Redacted } from "effect";

export type SignInProvider = "google";

const googleKeys = Config.option(
	Config.all({ id: Config.String("GOOGLE_SIGN_IN_CLIENT_ID"), secret: Config.Redacted("GOOGLE_SIGN_IN_CLIENT_SECRET") }),
);

// A provider without its keys is not offered, so an app runs on a machine that has none. A host such as Railway passes a missing one as "".
export const providerKeys = Effect.fnUntraced(function* (names: readonly SignInProvider[] = []) {
	const google = names.includes("google") ? Option.filter(yield* googleKeys, ({ id }) => id !== "") : Option.none();
	return Option.match(google, {
		onNone: () => ({}),
		// Many people have several Google accounts, so Google asks which one instead of taking the last.
		onSome: ({ id, secret }) => ({ google: { clientId: id, clientSecret: Redacted.value(secret), prompt: "select_account" as const } }),
	});
});

export type ProviderKeys = Effect.Success<ReturnType<typeof providerKeys>>;
