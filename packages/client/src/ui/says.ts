import { own } from "#ui/own.ts";
import type { Notice } from "#ui/Sending.ts";

// What the corner of the page tells once a command has worked: words, or a function that makes them from the answer.
export type Says<A> = string | ((value: A) => Notice | string | undefined);

export function noticeOf<A>(says: Says<A>, value: A): Notice | undefined {
	const said = typeof says === "string" ? says : own(() => says(value));
	return typeof said === "string" ? { message: said } : said;
}
