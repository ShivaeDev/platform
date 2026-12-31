import { Effect, Semaphore } from "effect";
import type { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { shrunkSize } from "#shrunkSize.ts";
import { unreadablePhoto } from "#unreadablePhoto.ts";

const QUALITY = 0.85;

async function shrunk(file: Blob): Promise<Blob> {
	const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
	const { height, width } = shrunkSize(bitmap.width, bitmap.height);
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext("2d");
	if (context === null) {
		throw new Error("This browser cannot resize photos");
	}
	context.drawImage(bitmap, 0, 0, width, height);
	bitmap.close();
	return await new Promise((resolve, reject) => {
		canvas.toBlob((made) => (made === null ? reject(new Error("The photo could not be encoded")) : resolve(made)), "image/jpeg", QUALITY);
	});
}

// A phone's photo of 48 megapixels takes about 200 MB while it is open, and a phone ends a page that opens several at once.
const oneByOne = Semaphore.makeUnsafe(1);

// Drawing it again also leaves everything behind that the camera wrote beside the picture, such as where it was taken.
export function shrinkPhoto(file: Blob): Effect.Effect<Blob, BadRequest> {
	return oneByOne.withPermit(Effect.tryPromise({ catch: () => unreadablePhoto, try: () => shrunk(file) }));
}
