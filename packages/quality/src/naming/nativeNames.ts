import { posix } from "node:path";
import { androidResources } from "#naming/androidResources.ts";
import { foldersAbove } from "#naming/foldersAbove.ts";

const BUNDLE = /\.(?:lproj|xcodeproj|xcworkspace)$/u;

const CATALOG = /(?:^|\/)[^/]+\.xcassets\//u;

function xcodeFolders(files: readonly string[]): ReadonlySet<string> {
	const folders = new Set<string>();
	for (const file of files) {
		for (const folder of foldersAbove(file)) {
			if (BUNDLE.test(folder) || CATALOG.test(`${folder}/`)) {
				folders.add(folder);
			}
			if (!folder.endsWith(".xcodeproj")) {
				continue;
			}
			const parent = posix.dirname(folder);
			folders.add(parent);
			folders.add(posix.join(parent, posix.basename(folder, ".xcodeproj")));
		}
	}
	return folders;
}

function swiftFolders(files: readonly string[]): readonly string[] {
	const packages = files.filter((file) => posix.basename(file) === "Package.swift").map((file) => posix.dirname(file));
	return packages.flatMap((root) => {
		const sources = posix.join(root, "Sources");
		const targets = files
			.filter((file) => file.startsWith(`${sources}/`))
			.map((file) => `${sources}/${file.slice(sources.length + 1).split("/")[0]}`);
		return [root, sources, ...targets];
	});
}

export function nativeNames(files: readonly string[]) {
	const android = androidResources(files);
	return {
		folders: new Set([...xcodeFolders(files), ...swiftFolders(files), ...android.folders]),
		messageFor: android.messageFor,
		owns: (path: string): boolean => android.owns(path) || CATALOG.test(path),
	};
}
