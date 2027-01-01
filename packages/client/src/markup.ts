// The little of HTML that a picture is made of, as the elements that the build draws.
export interface MarkupElement {
	readonly key: null;
	readonly props: Readonly<Record<string, unknown>>;
	readonly type: string;
}

const PART = /<!--[\s\S]*?-->|<\/[a-z][\w-]*>|<(?<tag>[a-z][\w-]*)(?<attributes>(?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(?<closed>\/?)>|[^<]+/giu;
const ATTRIBUTE = /(?<name>[^\s=]+)(?:="(?<value>[^"]*)")?/gu;
const ALONE = new Set(["br", "hr", "img"]);

export function plain(markup: string): string {
	return markup.replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
}

function styleOf(text: string) {
	return Object.fromEntries(
		[...text.matchAll(/(?<name>[\w-]+)\s*:\s*(?<value>(?:url\([^)]*\)|[^;])+)/gu)].map(({ groups: { name = "", value = "" } = {} }) => [
			name.startsWith("--") ? name : name.replaceAll(/-(?<letter>[a-z])/gu, (_, letter: string) => letter.toUpperCase()),
			value.trim(),
		]),
	);
}

function propsOf(attributes: string) {
	return Object.fromEntries(
		[...attributes.matchAll(ATTRIBUTE)].map(({ groups: { name = "", value = "" } = {} }) => {
			const text = plain(value);
			if (name === "style") {
				return [name, styleOf(text)];
			}
			return [name === "class" ? "className" : name, text];
		}),
	);
}

export function elementsOf(markup: string): readonly (MarkupElement | string)[] {
	const top: (MarkupElement | string)[] = [];
	const open = [top];
	for (const { 0: part, groups: { attributes = "", closed, tag } = {} } of markup.matchAll(PART)) {
		const inside = open.at(-1) ?? top;
		if (tag !== undefined) {
			const children: (MarkupElement | string)[] = [];
			inside.push({ key: null, props: { ...propsOf(attributes), children }, type: tag });
			if (closed === "" && !ALONE.has(tag)) {
				open.push(children);
			}
		} else if (part.startsWith("</")) {
			open.pop();
		} else if (!part.startsWith("<!--")) {
			inside.push(plain(part));
		}
	}
	return top;
}
