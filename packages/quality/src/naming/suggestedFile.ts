import { posix } from "node:path";
import { String as Str } from "effect";
import { exportFits } from "#naming/exportFits.ts";
import { repeatedFolder } from "#naming/repeatedFolder.ts";
import { isUpper, sameWord, wordsOf } from "#naming/words.ts";

interface Place {
	readonly folders: readonly string[];
	readonly path: string;
	readonly prefixes: readonly string[];
	readonly taken: ReadonlySet<string>;
}

// On a Mac, Send.ts and send.ts are one file.
function isFree(path: string, { path: own, taken }: Place): boolean {
	const file = path.toLowerCase();
	return file === own.toLowerCase() || !taken.has(file);
}

// The shortest name that spells the export and repeats no folder, so that a file is renamed once.
export function suggestedFile(name: string, place: Place): string | undefined {
	const folderWords = place.prefixes.flatMap(wordsOf);
	const words = wordsOf(name).filter((word) => !folderWords.some((folder) => sameWord(word, folder)));
	const stem = words.map((word, index) => (index === 0 && !isUpper(name) ? word : Str.capitalize(word))).join("");
	const file = `${stem}${posix.extname(place.path)}`;
	const fits = stem !== "" && exportFits(name, stem, place.folders) && repeatedFolder(stem, place.prefixes) === undefined;
	return fits && isFree(posix.join(posix.dirname(place.path), file), place) ? file : undefined;
}
