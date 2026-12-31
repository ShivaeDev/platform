import { Effect } from "effect";
import { getResult } from "effect/reactivity/AtomRegistry";
import { OnTheirWay } from "@shivaedev/contract/OnTheirWay.ts";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { pictureOf } from "#client/pictureOf.ts";
import { chosenPhoto } from "#client/ui/chosenPhoto.ts";
import { departPhoto } from "#client/ui/departPhoto.ts";
import { personAtoms } from "#client/ui/personAtoms.ts";
import { type At, keptPhoto } from "#client/ui/photoOnDevice.ts";

const lostPhoto = new NotFound({ message: "This photo is no longer there. Remove it and add it again." });

// A photo that did not arrive before the app was closed goes on from the device. One that is neither there nor on the server is lost: the app
// was closed before the photo was made small, or the text beside it waited for longer than the server keeps a photo.
export const resumePhoto = Effect.fnUntraced(function* (at: At) {
	const onTheirWay = yield* OnTheirWay;
	const registry = yield* personAtoms;
	if (onTheirWay.has(at.id) || registry.get(chosenPhoto(at.id)) !== null) {
		return;
	}
	const photo = yield* keptPhoto(at);
	const isOnServer = getResult(registry, pictureOf(at.id)).pipe(
		Effect.match({ onFailure: ({ _tag }) => _tag !== "NotFound", onSuccess: () => true }),
	);
	if (photo === undefined && (yield* isOnServer)) {
		return;
	}
	if (!onTheirWay.has(at.id)) {
		yield* departPhoto(at, photo === undefined ? lostPhoto : Effect.succeed(photo));
	}
});
