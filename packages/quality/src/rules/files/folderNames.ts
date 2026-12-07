import { posix } from "node:path";
import { Effect, Order, PathFilter, Schema } from "effect";
import { GlobDeclarations, gitignoreGlobs, globPatterns, validateGlobs } from "#config/globs.ts";
import { routeFiles } from "#inventory/routeFiles.ts";
import { nativeNames } from "#naming/nativeNames.ts";
import { packageLayout } from "#naming/packageLayout.ts";
import { KEBAB, PASCAL, sameWord } from "#naming/words.ts";
import { defineRule, type Finding } from "#rule.ts";

const SNAKE = /^[a-z0-9]+(?:_[a-z0-9]+)*$/u;

const CODE = /\.[cm]?[jt]sx?$/u;

const FolderNamesOptions = Schema.Struct({
	content: GlobDeclarations,
	toolOwned: GlobDeclarations,
});

function foldersIn(files: readonly string[]): readonly string[] {
	const folders = new Set<string>();
	for (const file of files) {
		for (let folder = posix.dirname(file); folder !== "."; folder = posix.dirname(folder)) {
			folders.add(folder);
		}
	}
	return [...folders].sort(Order.String);
}

function stemsIn(files: readonly string[]): ReadonlySet<string> {
	return new Set(files.filter((file) => CODE.test(file)).map((file) => `${posix.dirname(file)}/${posix.basename(file).replace(CODE, "")}`));
}

function isModule(folder: string, stems: ReadonlySet<string>): boolean {
	const name = posix.basename(folder);
	return stems.has(`${folder}/${name}`) || stems.has(`${posix.dirname(folder)}/${name}`);
}

function packageMessage(folder: string, packageName: string): string | undefined {
	const expected = packageName.replace(/^@[^/]+\//u, "");
	const segments = folder.split("/");
	const matches = segments.some((_, start) => {
		const tail = segments.slice(start).join("-").split("-");
		const name = expected.split("-");
		return tail.length === name.length && tail.every((word, index) => sameWord(word, name[index] ?? ""));
	});
	return matches
		? undefined
		: `The folder of the package ${packageName} must match a trailing run of its folder path joined with "-" as "${expected}", with each segment singular or plural.`;
}

function groupMessage(name: string): string | undefined {
	if (PASCAL.test(name)) {
		return `"${name}" is PascalCase but holds no ${name}.ts or ${name}.tsx. A PascalCase folder is a module named after its main file: add that file, or name the folder in kebab-case.`;
	}
	return KEBAB.test(name.replace(/^\./u, ""))
		? undefined
		: `"${name}" groups files, so it is named in kebab-case, such as test-support/. A folder named after a file beside or inside it is a module and takes that file's name.`;
}

interface Context {
	readonly content: PathFilter.PathFilter;
	readonly names: ReadonlyMap<string, string>;
	readonly owned: ReadonlySet<string>;
	readonly stems: ReadonlySet<string>;
	readonly toolOwned: PathFilter.PathFilter;
}

function messageFor(folder: string, context: Context): string | undefined {
	const name = posix.basename(folder);
	if (name === "internal") {
		return 'A folder named "internal" implies privacy that export maps do not enforce. Move its files into the parent folder or a folder named after their job.';
	}
	if (context.owned.has(folder) || PathFilter.excludes(context.toolOwned, folder, { directory: true })) {
		return undefined;
	}
	const packageName = context.names.get(folder);
	if (packageName !== undefined) {
		return packageMessage(folder, packageName);
	}
	if (isModule(folder, context.stems)) {
		return undefined;
	}
	if (PathFilter.excludes(context.content, folder, { directory: true })) {
		return SNAKE.test(name) ? undefined : `"${name}" holds content, so it is named in snake_case, such as forest_path/.`;
	}
	return groupMessage(name);
}

export const folderNames = defineRule({
	check: ({ files, options, readText, root }) =>
		Effect.gen(function* () {
			const layout = yield* packageLayout({ files, readText });
			const routes = yield* routeFiles(root);
			const context: Context = {
				content: gitignoreGlobs(globPatterns(options.content)),
				names: layout.names,
				owned: new Set([...nativeNames(files).folders, ...routes.folders]),
				stems: stemsIn(files),
				toolOwned: gitignoreGlobs(globPatterns(options.toolOwned)),
			};
			return foldersIn(files).flatMap((folder): readonly Finding[] => {
				const message = messageFor(folder, context);
				return message === undefined ? [] : [{ file: folder, message }];
			});
		}),
	description:
		"Folders cannot be named internal. A trailing run of a package's folder path joined with hyphens matches its unscoped name, with each segment singular or plural. A module folder is named after its main file, a content folder in snake_case and every other folder in kebab-case. TanStack Router configuration owns route folder names.",
	id: "files/folder-names",
	options: Schema.toStandardSchemaV1(FolderNamesOptions, { parseOptions: { errors: "all", onExcessProperty: "error" } }),
	validate: validateGlobs,
});
