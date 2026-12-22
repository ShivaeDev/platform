import { mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import process from "node:process";
import type { FailedTest } from "#server/adapters/failureReport.ts";
import { toJson } from "#server/render.ts";
import { wrap } from "#server/wrap.ts";

function slug(text: string): string {
	return text
		.toLowerCase()
		.replaceAll(/[^a-z0-9.]+/gu, "-")
		.slice(0, 80);
}

export function writeSnapshot(name: string, test: FailedTest, value: unknown, characters: number): string[] {
	const heading = `The ${name} when the test failed`;
	const file = join(process.cwd(), "node_modules", ".cache", "test-story", `${slug(basename(test.file))}--${slug(test.name)}--${slug(name)}.json`);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, toJson(value, 2));
	return wrap(`${heading} is ${characters} characters of JSON, too long to print here. Read it in ${relative(process.cwd(), file)}`);
}
