import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { packTemplate } from "#packTemplate.ts";

const COMMIT = "0123456789abcdef0123456789abcdef01234567";

export function templateSource(root: string, { realStarter = false } = {}) {
	const starter = realStarter ? fileURLToPath(new URL("../../../../examples/starter", import.meta.url)) : join(root, "starter");
	const output = join(root, "template.json");
	if (!realStarter) {
		mkdirSync(starter);
		writeFileSync(join(starter, "published-versions.json"), "{}");
	}
	return {
		files: (files: Readonly<Record<string, string>>) => {
			for (const [path, content] of Object.entries(files)) {
				mkdirSync(dirname(join(starter, path)), { recursive: true });
				writeFileSync(join(starter, path), content);
			}
		},
		output,
		pack: () => packTemplate(starter, output, COMMIT).pipe(Effect.provide(NodeServices.layer)),
		starter,
	};
}
