import type { SourceFile } from "@typescript/native/ast";
import { builtBy } from "#builtBy.ts";
import { type FileRegistrations, isServerPath } from "#registrations.ts";

export function adminScreens(file: string, source: SourceFile): Omit<FileRegistrations, "file"> {
	const found = builtBy(source, "@shivaedev/admin/client/adminApp.ts", "adminScreen");
	// Server code never reaches the browser bundle, so the list must never import a file under a server folder.
	return found.length > 0 && isServerPath(file)
		? {
				refusals: [
					`exports ${found.join(", ")} built by adminScreen in server code, which the list of admin screens never imports; move it to the module's client/admin/`,
				],
				registrations: [],
			}
		: { refusals: [], registrations: found };
}
