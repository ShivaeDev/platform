import { Deferred, Effect, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { pictureUrl } from "#client/adapters/pictureUrl.ts";
import { shrinkPhoto } from "#client/adapters/shrinkPhoto.ts";
import { askForPhoto } from "#client/askForPhoto.ts";
import { PhotoId } from "#PhotoId.ts";

const EMPTY_PICTURE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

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
	const read = Effect.fnUntraced(function* (file: Blob, { key, shrunk }: HeldPhoto) {
		const registry = yield* AtomRegistry;
		yield* shrinkPhoto(file).pipe(
			Effect.onExit((exit) => Deferred.done(shrunk, exit)),
			Effect.tapError(() => Effect.sync(() => registry.update(photos, (held) => held.filter((photo) => photo.key !== key)))),
			Effect.flatMap(pictureUrl),
			Effect.flatMap((preview) => change(key, { preview })),
		);
	});
	// All are held before the first is read, so that a Save in the meantime waits for every one of them.
	const add = Effect.fnUntraced(function* (files: readonly Blob[]) {
		const registry = yield* AtomRegistry;
		const added = yield* Effect.forEach(
			files,
			Effect.fnUntraced(function* (file) {
				next += 1;
				return { file, held: { id: undefined, key: next, preview: EMPTY_PICTURE, shrunk: yield* Deferred.make<Blob, BadRequest>() } };
			}),
		);
		registry.update(photos, (held) => [...held, ...added.map((photo) => photo.held)]);
		yield* Effect.validate(added, ({ file, held }) => read(file, held), { concurrency: 2, discard: true });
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
		add: Atom.fn<readonly Blob[]>()(add, { concurrent: true }),
		photos,
		// Each is sent to its end, also when another has failed meanwhile, so the next Save sends only the missing ones.
		upload: Effect.gen(function* () {
			const held = (yield* AtomRegistry).get(photos);
			const sent = yield* Effect.forEach(held, (photo) => Effect.exit(arrive(photo)), { concurrency: 3 });
			return yield* Effect.all(sent);
		}),
	};
}
