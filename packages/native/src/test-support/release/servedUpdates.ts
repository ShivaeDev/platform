import { nativeSeal, releaseKey } from "@shivaedev/test-kits/native/signedRelease.ts";
import { NO_BUILD } from "#feed/capacitorShell.ts";
import { writePackages } from "#test/notesApp.ts";
import { declare, given, releases } from "#test/release/story.ts";
import type { World } from "#test/release/World.ts";

interface ServedUpdate {
	readonly capacitor?: 8 | 9;
	readonly declared?: number;
	readonly key?: "another" | "the declared";
	readonly needs?: number;
}

// The app takes updates from build `declared` on, and its host serves one that needs build `needs`.
export function takesUpdates(what: string, { capacitor = 9, declared = 8, key = "the declared", needs = declared }: ServedUpdate = {}) {
	return releases.trait("world", `the app takes updates from build ${declared}, and its host serves one that ${what}`, function* (world) {
		const own = yield* releaseKey;
		const signer = key === "another" ? yield* releaseKey : own;
		const { id, origin, parts } = world.app;
		const updates = { minimumBuild: { android: declared, ios: declared }, publicKey: own.publicKey };
		const minimumBuild = { android: needs, ios: needs };
		world.feed = {
			release: yield* signer.sign({
				archive: "a".repeat(64),
				aud: id,
				channel: "stable",
				iat: 1_700_000_000,
				iss: origin,
				minimumBuild: capacitor === 8 ? minimumBuild : NO_BUILD,
				page: "b".repeat(64),
				...nativeSeal("a".repeat(64)),
				...(capacitor === 8 ? {} : { shell: { capacitor, minimumBuild } }),
			}),
		};
		const app = { ...world.app, parts: { ...parts, updates } };
		yield* writePackages(world.root, app);
		yield* declare(world, app);
	});
}

export function hostAnswersFeed(what: string, feed: World["feed"]) {
	return given(`the host ${what}`, (world) => {
		world.feed = feed;
	});
}
