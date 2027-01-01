import { dirname, join, relative, resolve, sep } from "node:path";
import { Effect } from "effect";
import type { RuleInputs } from "#rule.ts";

// The pnpm-workspace.yaml that pnpm uses for a directory: its own or the next one above, also above the checked root.
export const nearestWorkspace = Effect.fn("Manifests.nearestWorkspace")(function* (
	{ readText, root }: Pick<RuleInputs, "readText" | "root">,
	start: string,
) {
	let directory = resolve(root, start);
	while (true) {
		const file = relative(root, join(directory, "pnpm-workspace.yaml")).split(sep).join("/");
		const text = yield* readText(file);
		if (text !== undefined) {
			return { file, text };
		}
		const parent = dirname(directory);
		if (parent === directory) {
			return undefined;
		}
		directory = parent;
	}
});
