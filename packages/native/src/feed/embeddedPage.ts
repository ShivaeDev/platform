import { Clock, Effect, Option, Path } from "effect";
import type { PageVersion } from "#feed/PageVersion.ts";
import { pageVersion } from "#feed/PageVersion.ts";
import { pageIdentity } from "#feed/pageIdentity.ts";
import { readIfPresent } from "#files.ts";
import { CONFIG_FILE } from "#projects/capacitorConfig.ts";

// The page that sync puts into the projects. It keeps its time for as long as it is the same page, so a second run changes nothing.
export const embeddedPage = Effect.fn("Native.embeddedPage")(function* (root: string, files: ReadonlyMap<string, Uint8Array>) {
	const path = yield* Path.Path;
	const page = yield* pageIdentity(files);
	const config = Option.map(yield* readIfPresent(path.join(root, CONFIG_FILE)), (content) => new TextDecoder().decode(content));
	const earlier = pageVersion(/0\.0\.0\+\d+-[\da-f]{64}/u.exec(Option.getOrElse(config, () => ""))?.[0] ?? "");
	return earlier.page === page ? earlier : ({ builtAt: Math.floor((yield* Clock.currentTimeMillis) / 1000), page } satisfies PageVersion);
});
