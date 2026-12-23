import type { SourceFile } from "@typescript/native/ast";
import { builtBy } from "#builtBy.ts";
import { exportsAnything } from "#exportedVariables.ts";
import { type FileRegistrations, isServerPath } from "#registrations.ts";

const CLIENT_MODULE = "@shivaedev/react/client/module.ts";

export function isClientModuleFile(file: string): boolean {
	return /[\\/]modules[\\/].+[\\/]client[\\/](?:admin[\\/])?module\.tsx?$/u.test(file);
}

export function clientModulesIn(file: string, source: SourceFile): Omit<FileRegistrations, "file"> {
	const found = builtBy(source, CLIENT_MODULE, "clientModule");
	// Server code never reaches the browser bundle, so the client's list must never import a file under a server folder.
	if (found.length > 0 && isServerPath(file)) {
		return {
			refusals: [
				`exports ${found.join(", ")} built by clientModule in server code, which the client's module list never imports; move it to the module's client/module.tsx`,
			],
			registrations: [],
		};
	}
	const unfound = found.length === 0 && isClientModuleFile(file) && exportsAnything(source);
	return {
		refusals: unfound
			? [
					`exports no client module, so the client's module list leaves its module out; export the module as a const built by clientModule from ${CLIENT_MODULE}`,
				]
			: [],
		registrations: found,
	};
}
