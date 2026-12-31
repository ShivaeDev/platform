import { Context, Effect, FileSystem, Option, Path } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import { EVERYWHERE, prerenderedPages } from "#prerenderedPages.ts";

interface BuiltPage {
	readonly html: string;
	readonly origin: string;
}

// The HTML that starts the app, with the preview the build wrote into it. A host without a built page has none.
export class AppPage extends Context.Service<AppPage, Option.Option<BuiltPage>>()("@shivaedev/server/AppPage") {}

export const appPage = Effect.fn("Server.appPage")(function* (assets: AssetOptions | undefined) {
	if (assets === undefined) {
		return Option.none<BuiltPage>();
	}
	const { origin } = yield* publicOrigin;
	const built = (yield* prerenderedPages(assets.root)).find((each) => each.path === EVERYWHERE);
	if (built !== undefined) {
		return Option.some({ html: built.text, origin });
	}
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	return yield* fs.readFileString(path.join(assets.root, "index.html")).pipe(
		Effect.map((html) => Option.some({ html, origin })),
		Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(Option.none<BuiltPage>())),
	);
});
