import { Effect, FileSystem, Path } from "effect";
import { command, requireThat } from "#package-check/io.ts";
import { packedInstaller } from "#starter-published/packedInstaller.ts";
import { phase } from "#starter-published/phase.ts";
import { customized, HOME, restoreStarter } from "#starter-published/restore.ts";

// The app that create-app just made is built and tested in the same run, so an upgraded app with the same files needs neither again.
const checkUpgraded = Effect.fn("Published.checkUpgraded")(function* (app: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const generated = yield* command(app, "git", ["show", `HEAD~1:${HOME}`]);
	yield* requireThat(
		(yield* fs.readFileString(path.join(app, HOME))) === customized(generated),
		`The upgraded ${HOME} must be the current one with the app's own words.`,
	);
	yield* command(app, "git", ["add", "--all"]);
	// Both installs resolve on their own, and a dependency published between them changes only the lockfile.
	const others = [".", `:!${HOME}`, ":!pnpm-lock.yaml"];
	const different = yield* command(app, "git", ["diff", "--cached", "--name-status", "HEAD~1", "--", ...others]);
	yield* requireThat(different === "", `The upgraded app must have the files of a new one, but these differ:\n${different}`);
});

export const upgradeStarter = Effect.fn("Published.upgradeStarter")(function* (
	root: string,
	temporary: string,
	original: string,
	current: string,
	tarballs: Readonly<Record<string, string>>,
) {
	const paths = yield* Path.Path;
	const directory = paths.join(temporary, "upgrade");
	const app = `${original}-upgraded`;
	yield* command(temporary, "git", ["clone", "--quiet", original, app]);
	if (!(yield* phase("upgrade prepare", restoreStarter(root, paths.basename(original), app, directory)))) {
		return yield* Effect.log("Nothing to upgrade: the previous starter draws with React.");
	}
	const path = yield* packedInstaller(root, directory, tarballs);
	yield* Effect.log("Upgrading the app with a committed customization.");
	yield* Effect.log(yield* phase("upgrade install and typecheck", command(app, "env", [`PATH=${path}`, current, "update"])));
	yield* checkUpgraded(app);
});
