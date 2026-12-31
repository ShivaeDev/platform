import { Effect } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { bytesOf } from "#fileContent.ts";
import { type Template, templateText } from "#template.ts";

const PROJECT = ".railway/project.ts";
const VOLUME = /\bvolume\("(?<name>[^"]+)"/u;

// Railway makes a new, empty disk for a volume with another name, so a name that the starter changed is only for new apps.
export const withKeptVolume = Effect.fn("CreateApp.withKeptVolume")(function* (before: Template, after: Template) {
	const name = VOLUME.exec(yield* templateText(before, PROJECT))?.groups?.name;
	if (name === undefined) {
		return after;
	}
	const project = (yield* templateText(after, PROJECT)).replace(VOLUME, `volume("${name}"`);
	return after.map((entry) => (entry.path === PROJECT ? { ...entry, content: Base64.encode(bytesOf(project)) } : entry));
});
