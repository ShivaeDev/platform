export interface PreviewWords {
	readonly description?: string;
	readonly picture?: string;
	readonly title: string;
}

function tagsNamed(names: string): RegExp {
	return new RegExp(`<meta\\b(?=(?:"[^"]*"|[^">])*\\bproperty="og:(?:${names})")(?:"[^"]*"|[^">])*>`, "giu");
}

const WORDS = tagsNamed("title|description");
const PICTURE = tagsNamed("image(?::\\w+)?");

function tag(name: string, content: string): string {
	const text = content.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
	return `<meta content="${text}" property="og:${name}"/>`;
}

// The title and description of the page itself stay, because the app takes its name from them.
export function previewedPage(html: string, { description, picture, title }: PreviewWords, origin: string): string {
	const tags = [
		tag("title", title),
		...(description === undefined ? [] : [tag("description", description)]),
		...(picture === undefined ? [] : [tag("image", new URL(picture, origin).href)]),
	].join("");
	const kept = html.replace(WORDS, "");
	return (picture === undefined ? kept : kept.replace(PICTURE, "")).replace(/(?=<\/head>)/iu, () => tags);
}
