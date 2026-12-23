import { Schema } from "effect";

const Sha256 = Schema.String.check(Schema.isPattern(/^[\da-f]{64}$/u));
const Build = Schema.Int.check(Schema.isGreaterThan(0));
const Builds = Schema.Struct({ android: Build, ios: Build });

// What the host says about its newest page, beside the app, the host and the time of the build, which stand in the token's own claims.
// Phones that are out there refuse every channel but this one, so another one can be added without reaching them. The checksum and the
// session key are what the plugin's native code checks with the same key before it installs the archive.
export const PageRelease = Schema.Struct({
	archive: Sha256,
	channel: Schema.Literal("stable"),
	checksum: Schema.String.check(Schema.isPattern(/^[\da-f]{512}$/u)),
	iat: Schema.Int.check(Schema.isGreaterThan(0)),
	minimumBuild: Builds,
	page: Sha256,
	sessionKey: Schema.String.check(Schema.isPattern(/^[\d+/a-z]{22}==:[\d+/a-z]{342}==$/iu)),
	shell: Schema.optionalKey(Schema.Struct({ capacitor: Schema.Int, minimumBuild: Builds })),
});

export type PageRelease = typeof PageRelease.Type;

const LONGEST_TOKEN = 4096;

export const Feed = Schema.Struct({ release: Schema.NullOr(Schema.String.check(Schema.isMaxLength(LONGEST_TOKEN))) });

export const RELEASE_TYPE = "shivaedev-native-update+jwt";

// What `updates build` makes and the host serves beside the web build's dist: the feed, and archives named after their SHA-256.
export const UPDATE_FOLDER = "dist-updates";

export const FEED_FILE = "release.json";

export const FEED_PATH = "/_platform/native-update";

export function archivePath(archive: string): string {
	return `${FEED_PATH}/${archive}.zip`;
}
