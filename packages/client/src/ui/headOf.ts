import { Head } from "effect/ui";
import { HtmlHead } from "effect/ui/html";
import type { AppHead } from "#appHead.ts";

// Somebody with many windows open finds the app by its name. A finished page says its whole title itself, as a search engine shows it.
export function headOf({ description, name, title: whole }: AppHead, isFinished: boolean) {
	return [
		Head.titleTemplate((title) => (name === undefined || isFinished || title.includes(name) ? title : `${title} · ${name}`)),
		...(whole === undefined ? [] : [Head.title(whole)]),
		...(description === undefined ? [] : [HtmlHead.meta({ content: description, name: "description" })]),
	];
}
