import { Effect, Path } from "effect";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { writeFiles } from "#test/notesApp.ts";
import type { PhoneProjects } from "#test/projectApp.ts";

// Where Firebase's settings lie and what they hold. A place inside starts at the application's own folder.
export interface GoogleServices {
	readonly inside?: string;
	readonly text?: string;
	readonly unset?: true;
}

export const placeGoogleServices = Effect.fn("NativeStory.placeGoogleServices")(function* (
	engine: PhoneProjects,
	{ inside, text = googleServicesFor(notes.app.id), unset }: GoogleServices,
) {
	const path = yield* Path.Path;
	const folder = inside === undefined ? engine.keys : engine.root;
	const file = inside ?? "google-services.json";
	yield* writeFiles(folder, { [file]: text });
	engine.services = unset === true ? "" : path.join(folder, file);
});
