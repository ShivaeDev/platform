import { relative } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

function fixture(name: string) {
	return relative(process.cwd(), fileURLToPath(new URL(`./${name}.ts`, import.meta.url)));
}

export const STORIES = fixture("failingStories");

export const REFUSED_TRAIT_STORIES = fixture("refusedTraitStories");

export const LOGGED_ERROR_STORIES = fixture("loggedErrorStories");

export const OUTCOME_STORIES = fixture("outcomeStories");

export const PLAIN_VALUE_STORIES = fixture("plainValueStories");

export const LARGE_BAKERY =
	"node_modules/.cache/test-story/failingstories.ts--bakery-story-writes-a-bakery-too-large-to-print-to-a-file--bakery.json";

export function report(...lines: string[]): string {
	return lines.join("\n");
}
