export interface Preview {
	readonly description?: string;
	// An address of the app, such as "/_platform/photos/7", which anybody may open. The app's own picture stays without it.
	readonly picture?: string;
	readonly title: string;
}

const WORDS = /<meta\b(?=(?:"[^"]*"|[^">])*\bproperty="og:(?:title|description)")(?:"[^"]*"|[^">])*>/giu;
const PICTURE = /<meta\b(?=(?:"[^"]*"|[^">])*\bproperty="og:image(?::[a-z]+)?")(?:"[^"]*"|[^">])*>/giu;

function tag(name: string, content: string): string {
	const text = content.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
	return `<meta content="${text}" property="og:${name}"/>`;
}

// The title and description of the page itself stay, because the app takes its name from them.
export function previewedPage(
	{ html, origin }: { readonly html: string; readonly origin: string },
	{ description, picture, title }: Preview,
): string {
	const tags = [
		tag("title", title),
		...(description === undefined ? [] : [tag("description", description)]),
		...(picture === undefined ? [] : [tag("image", `${origin}${picture}`)]),
	].join("");
	const page = picture === undefined ? html : html.replace(PICTURE, "");
	return page.replace(WORDS, "").replace(/(?=<\/head>)/iu, () => tags);
}
