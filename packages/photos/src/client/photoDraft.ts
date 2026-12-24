import { Deferred, Effect, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { pictureUrl } from "#client/adapters/pictureUrl.ts";
import { shrinkPhoto } from "#client/adapters/shrinkPhoto.ts";
import { askForPhoto } from "#client/askForPhoto.ts";
import { PhotoId } from "#PhotoId.ts";

// An empty picture for the moment that a phone takes to read a large photo, because an image without one shows as broken.
const STILL_READING = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

export interface ChosenPhoto {
	readonly key: number;
	readonly preview: string;
}

interface HeldPhoto extends ChosenPhoto {
	readonly id: string | undefined;
	readonly shrunk: Deferred.Deferred<Blob, BadRequest>;
}

const decodeAdded = Schema.decodeUnknownEffect(Schema.Struct({ id: PhotoId }));

const send = Effect.fn("Photos.send")(function* (photo: Blob) {
	const answer = yield* askForPhoto("", { body: photo, method: "POST" });
	return (yield* Effect.promise(() => answer.json()).pipe(Effect.flatMap(decodeAdded), Effect.orDie)).id;
});

export function photoDraft() {
	let next = 0;
	const photos = Atom.make<readonly HeldPhoto[]>([]);
	const change = Effect.fnUntraced(function* (key: number, changed: Partial<HeldPhoto>) {
		(yield* AtomRegistry).update(photos, (held) => held.map((photo) => (photo.key === key ? { ...photo, ...changed } : photo)));
	});
	const read = Effect.fnUntraced(function* (file: Blob) {
		const key = next;
		next += 1;
		const shrunk = yield* Deferred.make<Blob, BadRequest>();
		const registry = yield* AtomRegistry;
		registry.update(photos, (held) => [...held, { id: undefined, key, preview: STILL_READING, shrunk }]);
		yield* shrinkPhoto(file).pipe(
			Effect.onExit((exit) => Deferred.done(shrunk, exit)),
			Effect.tapError(() => Effect.sync(() => registry.update(photos, (held) => held.filter((photo) => photo.key !== key)))),
			Effect.flatMap(pictureUrl),
			Effect.flatMap((preview) => change(key, { preview })),
		);
	});
	const arrive = Effect.fnUntraced(function* ({ id, key, shrunk }: HeldPhoto) {
		if (id !== undefined) {
			return id;
		}
		const added = yield* send(yield* Deferred.await(shrunk));
		yield* change(key, { id: added });
		return added;
	});
	return {
		add: Atom.fn<readonly Blob[]>()((files) => Effect.validate(files, read, { concurrency: 2, discard: true }), {
			concurrent: true,
		}),
		photos,
		// After a lost connection only the missing ones are sent again. Each is sent to its end, also when another has failed meanwhile.
		upload: Effect.gen(function* () {
			const held = (yield* AtomRegistry).get(photos);
			const sent = yield* Effect.forEach(held, (photo) => Effect.exit(arrive(photo)), { concurrency: 3 });
			return yield* Effect.all(sent);
		}),
	};
}
