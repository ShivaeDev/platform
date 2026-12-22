import { Config, Effect, Option, Path, Result } from "effect";
import type { AppleKey } from "#server/release/ios/AppleKey.ts";
import { keyFile } from "#server/release/keyFile.ts";
import { refuse } from "#server/release/Refused.ts";
import { refuseProblems } from "#server/release/refuseProblems.ts";
import { requiredSetting, setting } from "#server/release/setting.ts";

const PAGE = "App Store Connect > Users and Access > Integrations > App Store Connect API";

// Both end up in arguments and in a path, so nothing but an id may pass.
const apiKeyId = Effect.fn("Native.apiKeyId")(function* () {
	const id = yield* requiredSetting("APPLE_API_KEY_ID", `the ID of a team key from ${PAGE}`);
	return /^[\dA-Z]{10}$/u.test(id) ? id : yield* refuse(`Set the variable APPLE_API_KEY_ID to the ten characters that ${PAGE} shows as the key's ID`);
});

const apiIssuer = Effect.fn("Native.apiIssuer")(function* () {
	const issuer = yield* requiredSetting("APPLE_API_ISSUER_ID", `the Issuer ID above the team keys in ${PAGE}`);
	return /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu.test(issuer)
		? issuer
		: yield* refuse(`Set the variable APPLE_API_ISSUER_ID to the Issuer ID above the team keys in ${PAGE}`);
});

const apiKeyFile = Effect.fn("Native.apiKeyFile")(function* (root: string) {
	const path = yield* Path.Path;
	const id = yield* apiKeyId();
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
	const checks = yield* Effect.all({ file: apiKeyFile(root), issuer: apiIssuer() }, { mode: "result" });
	yield* refuseProblems(checks);
	const { file, issuer } = yield* Effect.fromResult(Result.all(checks));
	return { ...file, issuer } satisfies AppleKey;
});
