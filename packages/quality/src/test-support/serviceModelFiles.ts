import { createRequire } from "node:module";
import { dirname } from "node:path";
import { repositoryLinks } from "#test/ruleStory.ts";

export function serviceResolves() {
	return repositoryLinks("node_modules/@shivaedev/service", dirname(createRequire(import.meta.url).resolve("@shivaedev/service/package.json")));
}
