const VIEWPORT = /<meta\b(?=[^>]*[\s"']name\s*=\s*["']?viewport["'\s/>])[^>]*>/giu;
const CONTENT = /(?<=[\s"'])content\s*=\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)'|(?<bare>[^\s"'>]+))/iu;
const SETTING = /(?<name>[^\s,;="']+)\s*=\s*(?<value>[^\s,;="']+)/gu;
const SCALE = /^(?:initial|maximum|minimum)-scale$/iu;

function withoutZoom(content: string): string {
	const own = [...content.matchAll(SETTING)]
		.map(({ groups }) => [groups?.name ?? "", groups?.value ?? ""] as const)
		.filter(([name]) => !SCALE.test(name));
	return [...own, ["initial-scale", 1], ["minimum-scale", 1], ["maximum-scale", 1]].map(([name, value]) => `${name}=${value}`).join(", ");
}

// An iPhone zooms into a focused field whose text is smaller than 16 pixels and stays there, unless the page's scale may not change. A browser
// takes the last viewport the page names, so each gets the one scale in place of its own.
export function phoneViewport(page: string): string {
	return page.replace(VIEWPORT, (meta) =>
		meta.replace(CONTENT, (_, double?: string, single?: string, bare?: string) => `content="${withoutZoom(double ?? single ?? bare ?? "")}"`),
	);
}
