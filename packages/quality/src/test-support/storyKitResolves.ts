import { createRequire } from "node:module";
import { dirname } from "node:path";
import { repositoryLinks } from "#test/ruleStory.ts";

export function storyKitResolves() {
	return repositoryLinks("node_modules/@shivaedev/test-story", dirname(createRequire(import.meta.url).resolve("@shivaedev/test-story/package.json")));
}
