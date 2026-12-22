import { Effect } from "effect";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";

export const commitAll = Effect.fn("CreateAppStory.commitAll")(function* (folder: string, message: string) {
	for (const args of [
		["add", "--all"],
		["-c", "user.name=App", "-c", "user.email=app@example.com", "commit", "-qm", message],
	]) {
		const result = yield* isolatedGit(folder, args);
		if (result.exitCode !== 0) {
			return yield* Effect.die(new Error(`git ${args.join(" ")} failed: ${result.stderr}`));
		}
	}
});
