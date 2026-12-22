import { FileSystem, Path } from "effect";
import { phoneProjects } from "#test/phoneProjects.ts";

// Where the variable GOOGLE_SERVICES_FILE points and what is there. A place without a folder is inside the application.
export function googleServices(what: string, change: { readonly inside?: string; readonly text?: string; readonly unset?: true }) {
	return phoneProjects.trait("application", `Firebase's settings ${what}`, function* (engine) {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		if (change.inside !== undefined) {
			const inside = path.join(engine.root, change.inside);
			yield* fs.copyFile(engine.services, inside);
			engine.services = inside;
		}
		if (change.text !== undefined) {
			yield* fs.writeFileString(engine.services, change.text);
		}
		if (change.unset === true) {
			engine.services = "";
		}
	});
}
