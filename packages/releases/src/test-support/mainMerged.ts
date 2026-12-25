import type { Edit } from "#test/edits.ts";
import { commit, git, write } from "#test/fixture.ts";
import { workspace } from "#test/workspace.ts";

export function mainMerged(description: string, changesets: readonly Edit[]) {
	return workspace.trait("changed", `main merges ${description}, and the release branch merges main`, function* ({ root }) {
		yield* commit(root, "Prepare release branch");
		yield* git(root, ["switch", "main"]);
		for (const { change, description: message, file } of changesets) {
			yield* write(root, file, change(undefined));
			yield* commit(root, message);
		}
		yield* git(root, ["switch", "feature"]);
		yield* git(root, ["merge", "--no-edit", "main"]);
	});
}
