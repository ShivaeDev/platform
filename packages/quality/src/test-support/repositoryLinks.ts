import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { repositoryStory } from "#test/repositoryStory.ts";

export function repositoryLinks(path: string, target: string) {
	return repositoryStory.trait("repository", `the repository links ${path} to ${target}`, (engine) => symlinkSync(target, join(engine.root, path)));
}
