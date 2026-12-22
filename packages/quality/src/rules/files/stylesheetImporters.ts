import { posix } from "node:path";
import { Effect } from "effect";
import { importGraph } from "#imports/graph.ts";
import { importTargets } from "#imports/targets.ts";
import type { RuleInputs } from "#rule.ts";

const STYLESHEET = /\.s?css$/u;

const CSS_IMPORT = /@import\s+(?:url\(\s*)?(?<quote>["']?)(?<target>[^"'()\s;]+)\k<quote>/gu;

const CSS_COMMENT = /\/\*[\s\S]*?\*\//gu;

// A stylesheet may name the one beside it without a leading "./".
function importsIn(path: string, text: string, present: ReadonlySet<string>) {
	return [...text.replace(CSS_COMMENT, "").matchAll(CSS_IMPORT)].map(({ groups }) => {
		const target = groups?.target ?? "";
		return { from: path, specifier: present.has(posix.join(posix.dirname(path), target)) ? `./${target}` : target };
	});
}

export const stylesheetImporters = Effect.fn("Files.stylesheetImporters")(function* (inputs: RuleInputs) {
	const stylesheets = inputs.files.filter((path) => STYLESHEET.test(path));
	const found = new Map<string, ReadonlySet<string>>();
	if (stylesheets.length === 0) {
		return found;
	}
	const present = new Set(inputs.files);
	const imports = yield* Effect.forEach(stylesheets, (path) => Effect.map(inputs.readText(path), (text = "") => importsIn(path, text, present)), {
		concurrency: "unbounded",
	});
	const requests = imports.flat();
	const targets = yield* importTargets(inputs.root, requests);
	const { edges } = yield* importGraph(inputs);
	const all = [...edges.filter(({ kind }) => kind === "import"), ...requests.map(({ from }, index) => ({ from, to: targets[index] }))];
	for (const { from, to } of all) {
		if (to?.kind === "file" && STYLESHEET.test(to.path)) {
			found.set(to.path, new Set(found.get(to.path)).add(from));
		}
	}
	return found;
});
