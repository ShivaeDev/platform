const TITLE = /<title\b[^>]*>(?<text>[\s\S]*?)<\/title>/iu;
const DESCRIPTION = /<meta\b(?=[^>]*\bname=(?<quote>["'])description\k<quote>)[^>]*>/iu;
const CONTENT = /\bcontent=(?:"(?<double>[^"]*)"|'(?<single>[^']*)')/iu;

function quoted(raw: string): string {
	return raw.replaceAll('"', "&quot;");
}

function plain(markup: string): string {
	return markup.replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
}

function contentOf(meta: string): string {
	const content = CONTENT.exec(meta);
	return content?.groups?.double ?? content?.groups?.single ?? "";
}

// The page's own tag replaces the template's and keeps the template's value in data-default, where the browser finds it for a route that names none.
function replaced(templateHead: string, pageHead: string, tag: RegExp, value: (found: RegExpExecArray) => string) {
	const own = tag.exec(pageHead);
	if (own === null) {
		return { pageHead, templateHead };
	}
	const found = tag.exec(templateHead);
	const recorded = ` data-default="${quoted(found === null ? "" : value(found))}"`;
	const marked = own[0].replace(/^<(?:title|meta)\b/iu, (opening) => `${opening}${recorded}`);
	return {
		pageHead: `${pageHead.slice(0, own.index)}${marked}${pageHead.slice(own.index + own[0].length)}`,
		templateHead: found === null ? templateHead : `${templateHead.slice(0, found.index)}${templateHead.slice(found.index + found[0].length)}`,
	};
}

export function prerenderedHead(templateHead: string, pageHead: string) {
	const titled = replaced(templateHead, pageHead, TITLE, (found) => found.groups?.text ?? "");
	return replaced(titled.templateHead, titled.pageHead, DESCRIPTION, (found) => contentOf(found[0]));
}

// What index.html says about the whole app, for a page that says nothing itself.
export function templateWords(template: string) {
	const description = DESCRIPTION.exec(template);
	return {
		description: description === null ? undefined : plain(contentOf(description[0])),
		name: plain(TITLE.exec(template)?.groups?.text ?? "").trim(),
	};
}
