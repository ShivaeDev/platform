import { Array } from "effect";
import { found } from "#finding/found.ts";
import { IN_WORD, isDone } from "#suggesting/isDone.ts";
import type { Suggests } from "#suggesting/Suggests.ts";

const MOST = 8;
const LONGEST = 40;
const CLOSES: Readonly<Record<string, string>> = { "(": ")", "[": "]", "{": "}" };

export interface Begun {
	readonly end: number;
	readonly offers: readonly { readonly inserts: string; readonly label: string; readonly more: string }[];
	readonly start: number;
}

function beginningOf(inserts: string) {
	return /^(?<sign>\W)\k<sign>*/u.exec(inserts)?.[0] ?? "";
}

function startOf(before: string, beginning: string) {
	const start = before.lastIndexOf(beginning);
	const isInWord = beginning.length === 1 && IN_WORD.test(before.charAt(start - 1));
	const written = before.slice(start + beginning.length);
	return start === -1 || isInWord || written.length > LONGEST || /^\s|\n/u.test(written) ? undefined : { start, written };
}

// A name goes on with the next word, and nobody wants to find "@adacan you" later. What ends in a bracket may have a comma behind it.
export function withSpace(inserts: string, behind: string): string {
	return IN_WORD.test(inserts.slice(-1)) && (behind === "" || behind.startsWith("\n") || IN_WORD.test(behind.charAt(0))) ? `${inserts} ` : inserts;
}

function endOf(text: string, caret: number, closes: string) {
	const end = closes === "" ? -1 : text.indexOf(closes, caret);
	return end === -1 || /[\n()[\]{}]/u.test(text.slice(caret, end)) ? caret : end + closes.length;
}

export function begunAt(suggests: Suggests, text: string, caret: number): Begun | undefined {
	const before = text.slice(0, caret);
	const started = Array.dedupe(suggests.map(([inserts]) => beginningOf(inserts))).flatMap((sign) => {
		const at = startOf(before, sign);
		return at === undefined ? [] : [{ ...at, beginning: sign }];
	});
	const last = started.toSorted((one, other) => other.start - one.start)[0];
	if (last === undefined) {
		return undefined;
	}
	const { beginning, start, written } = last;
	const all = suggests
		.filter(([inserts]) => beginningOf(inserts) === beginning)
		.map(([inserts, label, more = ""]) => ({ hidden: inserts, inserts, label, more }));
	const offers = found(all, written).slice(0, MOST);
	const closes = [...beginning].map((letter) => CLOSES[letter] ?? "").join("");
	return offers.length === 0 || isDone(all, before.slice(start), written) ? undefined : { end: endOf(text, caret, closes), offers, start };
}
