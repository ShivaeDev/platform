import { androidWatchesTabs } from "#test/androidWatchesTabs.ts";
import { androidRelease, configs, releaseRefusals, updaterSettings } from "#test/buildClaims.ts";
import { androidPageColor } from "#test/pageColorClaims.ts";
import type { PhoneProjects } from "#test/projectApp.ts";
import { androidClaims, androidWindowColor, iosClaims, launchPictures } from "#test/projectClaims.ts";
import { pushClaims } from "#test/push/claims.ts";
import { unencryptedHosts } from "#test/unencryptedHosts.ts";
import { viewportsOf } from "#test/viewportsOf.ts";

// What a story can ask of the projects that a sync wrote. None of it changes them, so several stories may read the same ones.
export function projectReadings(engine: Pick<PhoneProjects, "app" | "root">) {
	return {
		android: () => androidClaims(engine.root),
		androidPageColor: () => androidPageColor(engine.root, engine.app.id),
		androidRelease: () => androidRelease(engine.root),
		androidWatchesTabs: () => androidWatchesTabs(engine.root, engine.app.id),
		androidWindowColor: () => androidWindowColor(engine.root),
		configs: () => configs(engine.root),
		ios: () => iosClaims(engine.root),
		launchPictures: () => launchPictures(engine.root),
		push: () => pushClaims(engine.root, engine.app.id),
		releaseRefusals: () => releaseRefusals(engine.root),
		unencryptedHosts: () => unencryptedHosts(engine.root),
		updaterSettings: () => updaterSettings(engine.root),
		viewports: () => viewportsOf(engine.root, "dist-native/page/index.html"),
	};
}
