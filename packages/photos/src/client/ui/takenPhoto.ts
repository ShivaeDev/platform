import { Effect } from "effect";
import { HtmlFiles } from "effect/ui/html";
import { Dismissed } from "@shivaedev/client/ui/sendAfter.ts";
import { choosePhoto } from "#client/ui/travels.ts";

export const IMAGES = ["image/*"];

const dismissed = new Dismissed({ message: "No photo was chosen." });

export const takenPhoto = HtmlFiles.Files.use((files) => files.pick({ accept: IMAGES })).pipe(
	Effect.flatMap(({ files: [file] }) => (file === undefined ? dismissed : choosePhoto(file))),
);
