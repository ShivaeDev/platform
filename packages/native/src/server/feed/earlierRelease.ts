import { Effect, FileSystem, Option, Path, Schema } from "effect";
import { FEED_FILE, Feed, PageRelease, UPDATE_FOLDER } from "#feed/PageRelease.ts";

const Earlier = Schema.fromJsonString(PageRelease.mapFields(({ iat, page }) => ({ iat, page })));
const decodeFeed = Schema.decodeUnknownOption(Schema.fromJsonString(Feed));
const decodeClaims = Schema.decodeUnknownOption(Earlier);

// The page and the time of the release that the last build signed, which it read back as it wrote it.
export const earlierRelease = Effect.fn("Native.earlierRelease")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const file = path.join(root, UPDATE_FOLDER, FEED_FILE);
	if (!(yield* fs.exists(file))) {
		return Option.none();
	}
	const [, claims = ""] = Option.getOrUndefined(decodeFeed(yield* fs.readFileString(file)))?.release?.split(".") ?? [];
	return decodeClaims(Buffer.from(claims, "base64url").toString());
});
