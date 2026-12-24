import { CAMEL, isUpper, PASCAL, sameWord, wordsOf } from "#naming/words.ts";

function restIsFolders(rest: readonly string[], folders: readonly string[]): boolean {
	const folderWords = folders.flatMap(wordsOf);
	return rest.every((word) => folderWords.some((folder) => sameWord(word, folder)));
}

export function exportFits(name: string, stem: string, folders: readonly string[]): boolean {
	if (!(CAMEL.test(stem) || PASCAL.test(stem)) || isUpper(stem) !== isUpper(name)) {
		return false;
	}
	const filed = wordsOf(stem);
	const rest: string[] = [];
	let found = 0;
	for (const word of wordsOf(name)) {
		if (word === filed[found]) {
			found += 1;
		} else {
			rest.push(word);
		}
	}
	return found === filed.length && restIsFolders(rest, folders);
}
