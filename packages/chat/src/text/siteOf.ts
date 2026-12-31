import type { Markdown } from "effect/ui/html";

const HERE = "http://here.invalid";

// Read as a browser reads it, which also takes `/\\evil.test` for another site. A page of the app itself, a mail and a phone number have none.
function hostOf(address: string) {
	const url = URL.canParse(address, HERE) ? new URL(address, HERE) : undefined;
	return url === undefined || !url.protocol.startsWith("http") || url.origin === HERE ? undefined : url.host;
}

function wordsOf(content: readonly Markdown.Inline[]): string {
	return content
		.map((each) => {
			if ("content" in each) {
				return wordsOf(each.content);
			}
			return "value" in each ? each.value : "";
		})
		.join("");
}

// The site that a link leads to, where its words do not begin with it. The model wrote both, so the words may name another site, and the address may
// carry what somebody said.
export function siteOf({ content, url }: Markdown.Link) {
	const site = hostOf(url);
	const [said] = wordsOf(content)
		.trim()
		.replace(/^https?:\/\//iu, "")
		.split(/[/?#]/u);
	return said === site ? undefined : site;
}
