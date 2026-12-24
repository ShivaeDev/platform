import { Clock, Effect } from "effect";
import { versionText } from "@shivaedev/native/feed/PageVersion.ts";
import { nativeSeal } from "#native/signedRelease.ts";

const A_MINUTE = 60;

// Makes the pages of an app, each built a minute after the one before.
export const nextPages = Effect.map(Clock.currentTimeMillis, (now) => {
	const firstBuild = Math.floor(now / 1000);
	let made = 0;
	return (name: string) => {
		made += 1;
		const page = made.toString(16).padStart(64, "0");
		const builtAt = firstBuild + made * A_MINUTE;
		return { archive: page, builtAt, name, page, version: versionText({ builtAt, page }), ...nativeSeal(page) };
	};
});
