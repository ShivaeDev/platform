import { readFileSync } from "node:fs";
import * as taxonomy from "@shivaedev/errors/taxonomy.ts";
import type { SeedFile } from "#testing/adapters/tree.ts";

const PLUGIN = readFileSync(new URL("../../biome/plugins/one-owner.grit", import.meta.url), "utf8");

const OWNED: ReadonlySet<string> = new Set(Object.keys(taxonomy).filter((name) => /^[A-Z]/u.test(name)));

// Every capitalised word of the plugin is tried as a tag, so one that it still lists after the errors package drops it is reported and fails the story.
const TRIED: ReadonlySet<string> = new Set([...OWNED, ...(PLUGIN.match(/\b[A-Z]\w+/gu) ?? [])]);

export const secondErrors: SeedFile = {
	content: [...TRIED].map((tag) => `Schema.TaggedError()("${tag}", {});${OWNED.has(tag) ? " // reported" : ""}`).join("\n"),
	path: "src/errors.ts",
};
