import { Effect, Path } from "effect";
import { byText } from "#byText.ts";
import type { SourceTree } from "#compiler/sourceTrees.ts";
import { contractsFile } from "#contractsFile.ts";
import { pagesFile } from "#pages/file.ts";
import { routesFile } from "#pages/routesFile.ts";
import { sharedAddresses } from "#pages/sharedAddress.ts";
import { writtenPages } from "#pages/written.ts";
import type { Project } from "#project.ts";
import { mayRegister } from "#registrations.ts";
import { specifierFor } from "#specifiers.ts";

interface Placed {
	readonly module: string;
	readonly output: string;
}

// What the browser's side of the app needs from every feature. Written from syntax alone, so it needs no program.
export const clientFiles = Effect.fn("Build.clientFiles")(function* (
	{ generated, root }: Project,
	trees: readonly SourceTree[],
	placed: readonly Placed[],
) {
	const path = yield* Path.Path;
	function place(file: string) {
		return path.relative(root, file);
	}
	const found = trees.filter(({ file }) => mayRegister(place(file))).map(({ file, tree }) => ({ file, ...writtenPages(file, place(file), tree) }));
	const pages = found.flatMap((each) => each.pages).sort((left, right) => byText(left.name, right.name));
	const isApp = pages.length > 0 || trees.some(({ text }) => /generated\/client\/(?:contracts|pages|routes)/u.test(text));
	// A package that brings finished pages, such as the admin area, writes no list of them, and may take their addresses from elsewhere.
	const refusals = isApp
		? [...found.flatMap((each) => each.refusals.map((refusal) => `${place(each.file)}: ${refusal}`)), ...sharedAddresses(pages, place)]
		: [];
	if (!isApp || refusals.length > 0) {
		return { refusals, written: [] };
	}
	const folder = path.join(generated, "client");
	const output = path.join(folder, "pages.ts");
	const placedPages = yield* Effect.forEach(pages, (page) =>
		Effect.map(specifierFor(root, output, page.file), (specifier) => ({ ...page, specifier: specifier ?? page.file })),
	);
	const outputs = new Map(placed.map((each) => [each.module, each.output]));
	return {
		refusals,
		written: [
			{ content: yield* contractsFile(root, output, trees, outputs), output: path.join(folder, "contracts.ts") },
			{ content: pagesFile(placedPages), output },
			{ content: routesFile(pages), output: path.join(folder, "routes.ts") },
		],
	};
});
