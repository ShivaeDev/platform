import { Effect, Option } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { buildTool } from "#server/release/buildTool.ts";
import { refuse } from "#server/release/Refused.ts";
import { requiredSetting, setting } from "#server/release/setting.ts";

const teamOf = Effect.fn("Native.teamOf")(function* ({ association }: NativeApp) {
	if (association === undefined) {
		return yield* requiredSetting("APPLE_TEAM_ID", "your ten-character team id from developer.apple.com/account > Membership details");
	}
	const named = yield* setting("APPLE_TEAM_ID");
	return Option.isNone(named) || named.value === association.appleTeam
		? association.appleTeam
		: yield* refuse(`Unset APPLE_TEAM_ID or correct it; it is ${named.value}, and src/nativeApp.ts declares the team ${association.appleTeam}`);
});

// The team that signs the app, which has to own a distribution certificate in this Mac's Keychain.
export const signingTeam = Effect.fn("Native.signingTeam")(function* (app: NativeApp) {
	const team = yield* teamOf(app);
	if (!/^[\dA-Z]{10}$/u.test(team)) {
		return yield* refuse("Set the variable APPLE_TEAM_ID to the ten-character team id from developer.apple.com/account > Membership details");
	}
	const { stdout } = yield* buildTool("Reading the Keychain's certificates", "security", ["find-identity", "-v", "-p", "codesigning"]).pipe(
		Effect.catchTag("ReleaseFailed", ({ message }) => refuse(`Release an iOS app from a Mac. ${message}`)),
	);
	if (!stdout.split("\n").some((line) => /"(?:Apple|iPhone) Distribution: /u.test(line) && line.includes(`(${team})"`))) {
		return yield* refuse(
			`Create an Apple Distribution certificate in Xcode > Settings > Accounts > Manage Certificates, or import its .p12; the Keychain has none for team ${team}`,
		);
	}
	return team;
});
