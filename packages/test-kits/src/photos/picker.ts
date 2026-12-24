import { Effect } from "effect";
import { pickFiles } from "#photos/adapters/pickFiles.ts";
import { installCanvas } from "#photos/installCanvas.ts";

export const photoPicker = Effect.as(
	Effect.acquireRelease(Effect.sync(installCanvas), (restore) => Effect.sync(restore)),
	{ chooses: pickFiles },
);
