import { join, posix } from "node:path";
import { Effect, FileSystem } from "effect";
import { codeImports, type MarkdownDocument } from "#docs/codeImports.ts";
import { headingAnchors } from "#docs/headingAnchors.ts";
import { importFindings } from "#docs/importFindings.ts";
import { isDocument } from "#docs/isDocument.ts";
import { linkFindings } from "#docs/linkFindings.ts";
import { markdownLines } from "#docs/markdownLines.ts";
import { proseImports } from "#docs/proseImports.ts";
import { repositoryOf } from "#docs/repositoryLink.ts";
import { type WorkspacePackage, workspacePackages } from "#imports/workspace.ts";
import type { FilesystemFailure } from "#inventory/filesystem.ts";
import { readPackageManifest } from "#manifestInventory.ts";
import { defineRule, type RuleInputs } from "#rule.ts";

function anchorsReader(read: RuleInputs["readText"]): (path: string) => Effect.Effect<ReadonlySet<string> | undefined, FilesystemFailure> {
	const known = new Map<string, ReadonlySet<string> | undefined>();
	return (path) =>
		known.has(path)
			? Effect.succeed(known.get(path))
			: Effect.map(read(path), (text) => {
					const anchors = text === undefined ? undefined : headingAnchors(markdownLines(text));
					known.set(path, anchors);
					return anchors;
				});
}

const references = Effect.fn("Docs.references")(function* (inputs: RuleInputs) {
	const fs = yield* FileSystem.FileSystem;
	const packages: readonly WorkspacePackage[] = yield* workspacePackages(inputs);
	const manifests = new Map(
		yield* Effect.forEach(packages, (owner) =>
			Effect.map(readPackageManifest(inputs.readText, posix.join(owner.directory, "package.json")), (manifest) => [owner.name, manifest] as const),
		),
	);
	const shared = {
		anchors: anchorsReader(inputs.readText),
		exports: new Map([...manifests].map(([name, manifest]) => [name, manifest?.exports])),
		packages: new Map(packages.map((owner) => [owner.name, owner])),
		readText: inputs.readText,
		repository: repositoryOf(yield* readPackageManifest(inputs.readText, "package.json")),
		root: inputs.root,
	};
	const root = yield* fs.realPath(inputs.root);
	const read = Effect.fn("Docs.read")(function* (file: string) {
		const text = yield* inputs.readText(file);
		// A linked document, such as CLAUDE.md beside AGENTS.md, is checked once through its target.
		return text === undefined || (yield* fs.realPath(join(root, file))) !== join(root, file) ? [] : [{ file, lines: markdownLines(text) }];
	});
	const documents = (yield* Effect.forEach(inputs.files.filter(isDocument), read, { concurrency: "unbounded" })).flat();
	const inCode = yield* codeImports(documents);
	const findings = yield* Effect.forEach(
		documents,
		Effect.fn("Docs.checkDocument")(function* ({ file, lines }: MarkdownDocument) {
			const readme = packages.find((owner) => file === posix.join(owner.directory, "README.md"));
			const published = readme !== undefined && manifests.get(readme.name)?.private !== true ? readme.directory : undefined;
			const links = yield* linkFindings({ ...shared, published }, file, lines);
			const imports = yield* importFindings(shared, file, [...(inCode.get(file) ?? []), ...proseImports(lines, readme?.name)]);
			return [...links, ...imports].toSorted((left, right) => (left.line ?? 0) - (right.line ?? 0));
		}),
		{ concurrency: "unbounded" },
	);
	return findings.flat();
});

export const docsReferences = defineRule({
	check: references,
	description:
		"Links, heading anchors and documented modules and exports in Markdown resolve, so documentation cannot point at a file, a heading or an API that no longer exists.",
	id: "docs/references",
});
