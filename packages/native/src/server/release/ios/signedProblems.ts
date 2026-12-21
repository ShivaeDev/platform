import type { PlistDict } from "#projects/plist.ts";
import { signedEntitlements } from "#server/release/ios/signedEntitlements.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";
import { difference } from "#server/release/refuseSignedFile.ts";

function textOf(value: unknown): string | undefined {
	return typeof value === "string" ? value : JSON.stringify(value);
}

type Properties = Readonly<Record<string, unknown>>;

interface Signed {
	readonly entitlements: Properties;
	readonly properties: Properties;
}

interface Expected extends Pick<ReleaseRequest, "build" | "version"> {
	readonly entitlements: PlistDict;
	readonly id: string;
	readonly team: string;
}

// How a signed app or extension differs from what the declaration and the command ask for.
export function signedProblems({ entitlements, properties }: Signed, expected: Expected): readonly string[] {
	const { build, id, team, version } = expected;
	return [
		...difference("its signing team", textOf(entitlements["com.apple.developer.team-identifier"]), team),
		...Object.entries(expected.entitlements).flatMap(([name, value]) =>
			difference(`its entitlement ${name}`, textOf(entitlements[name]), signedEntitlements(textOf(value) ?? "", team)),
		),
		...(entitlements["get-task-allow"] === true ? ["it is signed for development"] : []),
		...difference("its id", textOf(properties.CFBundleIdentifier), id),
		...difference("its version", textOf(properties.CFBundleShortVersionString), version),
		...difference("its build number", textOf(properties.CFBundleVersion), String(build)),
	];
}
