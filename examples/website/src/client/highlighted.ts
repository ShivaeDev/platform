import type { Html } from "effect/ui/html";

const TOKENS =
	/(?<remark>\/\/.*)|(?<quote>"[^"]*"|`[^`]*`)|(?<keyword>\b(?:as|const|export|function|if|import|from|return|satisfies|type|yield)\b\*?)/gu;

export function highlighted<M>(h: Html.H<M>, source: string) {
	let end = 0;
	const pieces = [...source.matchAll(TOKENS)].flatMap(({ 0: found, groups, index }) => {
		const before = source.slice(end, index);
		end = index + found.length;
		const kind = Object.entries(groups ?? {}).find(([, value]) => value !== undefined)?.[0];
		return [before, h.span.key(`${index}`).class(kind).children(found)];
	});
	return h.pre(h.code(...pieces, source.slice(end)));
}
