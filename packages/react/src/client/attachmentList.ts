import { Clock, Deferred, Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRef from "effect/reactivity/AtomRef";
import type { DraftSession } from "@shivaedev/client/adapters/draftSession.ts";
import type { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { draftFiles, type KeptFiles } from "@shivaedev/form/draftFiles.ts";
import { fileUrl } from "#client/adapters/fileUrl.ts";

export interface Attachment {
	readonly key: number;
	readonly url: string | undefined;
}

export interface HeldFile extends Attachment {
	readonly file: Effect.Effect<Blob, BadRequest>;
}

export type Prepare = (file: Blob) => Effect.Effect<Blob, BadRequest>;

export type AttachmentList = ReturnType<typeof attachmentList>;

export function attachmentList(kept?: KeptFiles) {
	const held = AtomRef.make<readonly HeldFile[]>([]);
	const removed = new Set<number>();
	let last = 0;
	function remove(keys: readonly number[]) {
		for (const key of keys) {
			removed.add(key);
			kept?.forget(key);
		}
		held.update((files) => files.filter(({ key }) => !removed.has(key)));
	}
	function show(key: number, file: Blob) {
		return Effect.map(fileUrl(file), (url) => held.update((files) => files.map((each) => (each.key === key ? { ...each, url } : each))));
	}
	function keysNow() {
		return held.value.map(({ key }) => key);
	}
	const read = Effect.fnUntraced(function* (chosen: Blob, key: number, ready: Deferred.Deferred<Blob, BadRequest>, prepare: Prepare) {
		const file = yield* prepare(chosen).pipe(
			Effect.onExit((exit) => Deferred.done(ready, exit)),
			Effect.tapError(() => Effect.sync(() => remove([key]))),
		);
		if (!removed.has(key)) {
			kept?.keep({ addedAt: key, file });
			yield* show(key, file);
		}
	});
	kept?.read((stored) => {
		held.update((files) => [...stored.map(({ addedAt, file }) => ({ file: Effect.succeed(file), key: addedAt, url: undefined })), ...files]);
		return Effect.forEach(stored, ({ addedAt, file }) => show(addedAt, file), { discard: true });
	});
	return {
		// All are held before the first is read, so that a save in the meantime waits for every one of them.
		add: Effect.fnUntraced(function* (files: readonly Blob[], prepare: Prepare) {
			const now = yield* Clock.currentTimeMillis;
			const added = yield* Effect.forEach(files, (chosen) => {
				last = Math.max(now, last + 1);
				const key = last;
				return Effect.map(Deferred.make<Blob, BadRequest>(), (ready) => ({ chosen, key, ready }));
			});
			held.update((before) => [...before, ...added.map(({ key, ready }) => ({ file: Deferred.await(ready), key, url: undefined }))]);
			yield* Effect.validate(added, ({ chosen, key, ready }) => read(chosen, key, ready, prepare), { concurrency: 2, discard: true });
		}),
		clear: () => remove(keysNow()),
		held,
		remove: (key: number) => remove([key]),
		sending: () => {
			const keys = keysNow();
			return () => remove(keys);
		},
	};
}

const lists = new WeakMap<DraftSession, (place: string) => AttachmentList>();

// Every screen of this window that shows the same form holds the same list, so a photo that was sent after somebody left the form is gone when they return.
export function keptList(session: DraftSession, key: string, name: string): AttachmentList {
	let listAt = lists.get(session);
	if (listAt === undefined) {
		listAt = Atom.family((place: string) => attachmentList(draftFiles(session, place)));
		lists.set(session, listAt);
	}
	return listAt(`${key}/${name}`);
}
