export interface PreviewWords {
	readonly description?: string;
	readonly title: string;
}

const WORDS = /<meta\b(?=(?:"[^"]*"|[^">])*\bproperty="og:(?:title|description)")(?:"[^"]*"|[^">])*>/giu;

function tag(name: string, content: string): string {
	const text = content.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
	return `<meta content="${text}" property="og:${name}"/>`;
}

// The title and description of the page itself stay, because the app takes its name from them.
export function previewedPage(html: string, { description, title }: PreviewWords): string {
	const tags = `${tag("title", title)}${description === undefined ? "" : tag("description", description)}`;
	return html.replace(WORDS, "").replace(/(?=<\/head>)/iu, () => tags);
}
