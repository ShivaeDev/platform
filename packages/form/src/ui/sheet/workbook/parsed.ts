import { Effect, Option } from "effect";
import { Xml } from "effect/encoding";
import { typedText } from "#ui/sheet/typedText.ts";
import { Unreadable } from "#ui/sheet/Unreadable.ts";
import { MOST_UNPACKED } from "#ui/sheet/workbook/unpacked.ts";

export const broken = new Unreadable({ message: "This file can't be read. Open it, save it as .xlsx and choose that." });

export type Part = Option.Option<Xml.Element>;

// A part may be missing. One that can't be read may hold the format of a day or the zeros of a postcode, so nothing is taken without it.
export function parsed(part: Uint8Array | undefined): Effect.Effect<Part, Unreadable> {
	return part === undefined
		? Effect.succeedNone
		: Effect.fromResult(Xml.parse(part, { maxElementSize: MOST_UNPACKED, namespaces: "strict" })).pipe(
				Effect.mapBoth({ onFailure: () => broken, onSuccess: Option.some }),
			);
}

export function all(element: Part, ...path: readonly string[]): readonly Xml.Element[] {
	return path.reduce<readonly Xml.Element[]>((found, name) => found.flatMap((each) => Xml.children(each, `{*}${name}`)), Option.toArray(element));
}

// Excel writes a sign that XML can't hold as _x000D_, and a text that looks like one as _x005F_x000D_.
export function unescaped(text: string) {
	return text.replace(/_x(?<code>[\dA-F]{4})_/giu, (_, code: string) => String.fromCharCode(Number.parseInt(code, 16)));
}

export function wordsOf(element: Xml.Element) {
	const runs = [...Xml.children(element, "{*}t"), ...Xml.children(element, "{*}r").flatMap((run) => Xml.children(run, "{*}t"))];
	return typedText(unescaped(runs.map(Xml.text).join("")));
}
