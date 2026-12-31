import { Effect } from "effect";
import type { ForSignedIn } from "@shivaedev/client/ui/needs.ts";
import { type Sent, send } from "@shivaedev/client/ui/send.ts";
import { sendAfter } from "@shivaedev/client/ui/sendAfter.ts";
import { takenPhoto } from "#client/ui/takenPhoto.ts";
import { jpegSize } from "#jpegSize.ts";
import type { PhotoRef } from "#PhotoRef.ts";
import { unreadablePhoto } from "#unreadablePhoto.ts";

const shown = { name: "Photos.shown", run: (photo: PhotoRef) => Effect.succeed(photo) };

const takesOne = Effect.gen(function* () {
	const { id, photo } = yield* takenPhoto;
	const small = yield* photo;
	const size = jpegSize(new Uint8Array(yield* Effect.promise(() => small.arrayBuffer())));
	return size === null ? yield* unreadablePhoto : send(shown, { ...size, id });
});

// What a button `runs` to take or choose one photo and send a command with its id. Without a command `onDone` gets the photo at once, for a page
// that shows it and goes on.
export function takesPhoto(): Sent<PhotoRef, unknown, ForSignedIn>;
export function takesPhoto<A, E, R>(then: (photoId: string) => Sent<A, E, R>): Sent<A, unknown, ForSignedIn | R>;
export function takesPhoto(then?: (photoId: string) => Sent<unknown, unknown, unknown>) {
	return sendAfter("Photos.take", then === undefined ? takesOne : Effect.map(takenPhoto, ({ id }) => then(id)));
}
