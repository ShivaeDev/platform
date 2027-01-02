// The name of a picture ends in the hash of what it shows.
function withoutHashes(text: string) {
	return text.replaceAll(/-[a-f0-9]{12}(?=\.)/gu, "-[hash]");
}

function attributes(tag: string) {
	return Object.fromEntries([...tag.matchAll(/(?<name>[\w-]+)="(?<value>[^"]*)"/gu)].map((match) => [match[1], match[2]]));
}

function tagged(html: string, tag: "link" | "meta", key: string, value: string) {
	return Object.fromEntries(
		[...html.matchAll(new RegExp(`<${tag} [^>]*>`, "gu"))].map(([text]) => attributes(text)).map((found) => [found[key], found[value]]),
	);
}

// A page as its readers take it: a visitor its heading and title, a chat and a search engine its meta tags and links.
export function readPage(source: string) {
	const html = withoutHashes(source);
	const title = /<title(?: data-default="(?<otherPages>[^"]*)")?[^>]*>(?<own>[^<]*)<\/title>/u.exec(html)?.groups;
	const heading = /<div id="root" data-prerendered>.*<h1>(?<words>[^<]*)/su.exec(html)?.groups?.words;
	return {
		heading: heading ?? "not prerendered",
		links: tagged(html, "link", "rel", "href"),
		loadsTheApp: /<script type="module" crossorigin src="\/assets\/index-[\w-]+\.js">/u.test(html),
		named: tagged(html, "meta", "name", "content"),
		shared: tagged(html, "meta", "property", "content"),
		styles: [...html.matchAll(/<style>(?<rules>.*?)<\/style>/gsu)].map(({ groups }) => groups?.rules?.trim()),
		title: title?.own,
		titleOfOtherPages: title?.otherPages,
	};
}
