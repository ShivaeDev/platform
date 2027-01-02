import { letter } from "#ui/sheet/headingsOf.ts";
import type { Rule } from "#ui/sheet/template/ruleOf.ts";

export const LISTS = "Lists";
export const LOOKS_RIGHT = "Looks right";
// The lines of the hidden sheet: what is said of a wrong cell, and below it the words that the column takes.
export const FIRST_WORD = 2;
const MOST_LETTERS = 3900;

export function wordsAt(place: number, count: number) {
	const column = `${LISTS}!$${letter(place)}$`;
	return `${column}${FIRST_WORD}:$${letter(place)}$${FIRST_WORD + count - 1}`;
}

function partOf({ isNeeded, test, words }: Rule, place: number, line: number) {
	const cell = `${letter(place)}${line}`;
	const wrong = `${LISTS}!$${letter(place)}$1`;
	const passes = words.length > 0 ? `ISNUMBER(MATCH(TRIM(${cell}),${wordsAt(place, words.length)},0))` : test?.(cell);
	return `IFERROR(IF(TRIM(${cell})="",${isNeeded ? wrong : '""'},${passes === undefined ? '""' : `IF(${passes},"",${wrong})`}),${wrong})`;
}

// Names every fault of a line that Excel can see. It stands beside the columns, because whoever pastes a list over them wipes out their colours and rules.
// Excel takes no formula above 8192 letters, and all faults stand in it twice.
export function checkOf(rules: readonly Rule[], line: number) {
	const parts = rules.map((rule, place) => partOf(rule, place, line));
	const fitting = parts.filter((_, place) => parts.slice(0, place + 1).join("&").length <= MOST_LETTERS);
	const faults = `TRIM(${fitting.join("&")})`;
	return `IF(COUNTA(A${line}:${letter(rules.length - 1)}${line})=0,"",IF(${faults}="","${LOOKS_RIGHT}",${faults}))`;
}
