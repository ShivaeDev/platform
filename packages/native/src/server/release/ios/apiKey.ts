import { Config, Effect, Option, Path, Result } from "effect";
import type { AppleKey } from "#server/release/ios/AppleKey.ts";
import { keyFile } from "#server/release/keyFile.ts";
import { refuseProblems } from "#server/release/refuseProblems.ts";
import { requiredSetting, setting } from "#server/release/setting.ts";

const PAGE = "App Store Connect > Users and Access > Integrations > App Store Connect API";

const apiKeyFile = Effect.fn("Native.apiKeyFile")(function* (root: string) {
	const path = yield* Path.Path;
	const id = yield* requiredSetting("APPLE_API_KEY_ID", `the ID of a team key from ${PAGE}`);
	const home = yield* Config.String("HOME");
	// Where Apple's own tools look for the key.
	const usual = path.join(home, ".appstoreconnect/private_keys", `AuthKey_${id}.p8`);
	const file = yield* keyFile(
		root,
		Option.getOrElse(yield* setting("APPLE_API_KEY_FILE"), () => usual),
		"App Store Connect API key",
	);
	return { file, id };
});

export const apiKey = Effect.fn("Native.apiKey")(function* (root: string) {
	const issuer = requiredSetting("APPLE_API_ISSUER_ID", `the Issuer ID above the team keys in ${PAGE}`);
	const checks = yield* Effect.all({ file: apiKeyFile(root), issuer }, { mode: "result" });
	yield* refuseProblems(checks);
	const { file, issuer: named } = yield* Effect.fromResult(Result.all(checks));
	return { ...file, issuer: named } satisfies AppleKey;
});
