import type { Typed } from "#ui/sheet/cells/Typed.ts";
import type { Words } from "#ui/sheet/columnsOf.ts";

export function pick(text: string, choices: readonly unknown[], words: Words, says = (all: string) => `Write one of ${all}`): Typed {
	const wanted = text.toLowerCase();
	const pairs = [...new Set([...choices, ...(words?.keys() ?? [])])].map((choice) => [choice, words?.get(choice) ?? `${choice}`] as const);
	const [found, ...others] = pairs.filter(([, word]) => word.trim().toLowerCase() === wanted);
	if (others.length > 0) {
		return { wrong: `More than one is called ${text}` };
	}
	return found === undefined ? { wrong: says(pairs.map(([, word]) => word).join(", ")) } : { typed: found[0] };
}
