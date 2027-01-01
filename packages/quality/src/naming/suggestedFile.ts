import { posix } from "node:path";
import { exportFits } from "#naming/exportFits.ts";
import { repeatedFolder } from "#naming/repeatedFolder.ts";
import { isUpper, sameWord, wordsOf } from "#naming/words.ts";

// The shortest name that spells the export and repeats no folder, so that a file is renamed once.
export function suggestedFile(path: string, name: string, folders: readonly string[], repeatable: readonly string[]): string | undefined {
	const folderWords = repeatable.flatMap(wordsOf);
	const words = wordsOf(name).filter((word) => !folderWords.some((folder) => sameWord(word, folder)));
	const stem = words.map((word, index) => (index === 0 && !isUpper(name) ? word : `${word.charAt(0).toUpperCase()}${word.slice(1)}`)).join("");
	return stem !== "" && exportFits(name, stem, folders) && repeatedFolder(stem, repeatable) === undefined
		? `${stem}${posix.extname(path)}`
		: undefined;
}
