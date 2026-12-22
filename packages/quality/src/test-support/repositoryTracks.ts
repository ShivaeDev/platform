import { repositoryStory } from "#test/repositoryStory.ts";
import { git } from "#testing/adapters/git.ts";

export function repositoryTracks(...paths: readonly string[]) {
	return repositoryStory.trait("history", `git tracks ${paths.join(", ")}, ignored or not, without a commit`, function* (engine) {
		yield* git(engine.root, "init", "--quiet");
		yield* git(engine.root, "add", "--force", ...paths);
	});
}
