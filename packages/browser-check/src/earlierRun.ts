import { Effect, FileSystem } from "effect";

export const TAKEN_AT = "taken-at.txt";

export const earlierRun = Effect.fn("BrowserCheck.earlierRun")(function* (folder: string) {
	const fs = yield* FileSystem.FileSystem;
	const files = (yield* fs.readDirectory(folder)).filter((file) => file.endsWith(".png"));
	const pictures = yield* Effect.forEach(files, (file) => Effect.map(fs.readFile(`${folder}/${file}`), (png) => [file, png] as const));
	return { pictures: new Map(pictures), takenAt: new Date(yield* fs.readFileString(`${folder}/${TAKEN_AT}`)) };
});
