import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Effect } from "effect";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";
import { updates } from "#test/updates.ts";

export const enclosingRepository = updates.trait(
	"customized",
	"my-app is committed at apps/my-app with staged and unstaged sibling edits",
	(engine) =>
		Effect.gen(function* () {
			rmSync(join(engine.target, ".git"), { recursive: true });
			mkdirSync(join(engine.root, "apps"));
			const target = join(engine.root, "apps/my-app");
			renameSync(engine.target, target);
			engine.target = target;
			writeFileSync(join(engine.root, ".gitignore"), "/bin/\n");
			writeFileSync(join(engine.root, "upgrade.txt"), "original\n");
			writeFileSync(join(engine.root, "added.txt"), "sibling file\n");
			for (const args of [
				["init", "--quiet"],
				["add", "--all"],
				["-c", "user.name=App", "-c", "user.email=app@example.com", "commit", "-qm", "Commit the enclosing repository"],
			]) {
				const result = yield* isolatedGit(engine.root, args);
				if (result.exitCode !== 0) {
					return yield* Effect.die(new Error(result.stderr));
				}
			}
			writeFileSync(join(engine.root, "upgrade.txt"), "staged sibling\n");
			const staged = yield* isolatedGit(engine.root, ["add", "--", "upgrade.txt"]);
			if (staged.exitCode !== 0) {
				return yield* Effect.die(new Error(staged.stderr));
			}
			writeFileSync(join(engine.root, "upgrade.txt"), "unstaged sibling\n");
		}),
);
