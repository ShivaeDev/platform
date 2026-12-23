import { Result } from "effect";
import { CommandLine } from "effect/process";

export function shellWords(words: readonly string[]): string {
	return words.map((word) => Result.getOrThrow(CommandLine.quote(word))).join(" ");
}
