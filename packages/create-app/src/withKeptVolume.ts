import { Console, Effect } from "effect";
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
	const starter = yield* templateText(after, PROJECT);
	const starterName = VOLUME.exec(starter)?.groups?.name;
	if (starterName !== undefined && starterName !== name) {
		yield* Console.log(
			`Kept the name ${name} of the database's disk in ${PROJECT}. New apps call it ${starterName}, as Railway does. Take that name only if this app was never deployed, because a deployed one would get a new, empty disk.`,
		);
	}
	const project = starter.replace(VOLUME, `volume("${name}"`);
	return after.map((entry) => (entry.path === PROJECT ? { ...entry, content: Base64.encode(bytesOf(project)) } : entry));
});
