import { Effect } from "effect";
import { givesPhotos } from "#photos/adapters/gives.ts";
import { installCanvas } from "#photos/installCanvas.ts";

export const photoPicker = Effect.as(
	Effect.acquireRelease(Effect.sync(installCanvas), (restore) => Effect.sync(restore)),
	{ gives: givesPhotos },
);
