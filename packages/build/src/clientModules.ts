import type { SourceFile } from "typescript/ast";
import { builtForBrowser } from "#builtForBrowser.ts";
import { exportsAnything } from "#exportedVariables.ts";
import type { FileRegistrations } from "#registrations.ts";

const CLIENT_MODULE = "@shivaedev/react/client/module.ts";

export function isClientModuleFile(file: string): boolean {
	return /[\\/]modules[\\/].+[\\/]client[\\/](?:admin[\\/])?module\.tsx?$/u.test(file);
}

const clientModulesOf = builtForBrowser({
	builder: "clientModule",
	from: CLIENT_MODULE,
	home: "the module's client/module.tsx",
	list: "the client's module list",
});

export function clientModulesIn(file: string, source: SourceFile): Omit<FileRegistrations, "file"> {
	const found = clientModulesOf(file, source);
	const isFound = found.registrations.length + found.refusals.length > 0;
	return isFound || !(isClientModuleFile(file) && exportsAnything(source))
		? found
		: {
				refusals: [
					`exports no client module, so the client's module list leaves its module out; export the module as a const built by clientModule from ${CLIENT_MODULE}`,
				],
				registrations: [],
			};
}
