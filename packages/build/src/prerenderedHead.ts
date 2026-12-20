const TITLE = /<title\b[^>]*>(?<text>[\s\S]*?)<\/title>/iu;
const DESCRIPTION = /<meta\b(?=[^>]*\bname=(?<quote>["'])description\k<quote>)[^>]*>/iu;
const CONTENT = /\bcontent=(?:"(?<double>[^"]*)"|'(?<single>[^']*)')/iu;
const IMAGE = /<meta\b(?=[^>]*\bproperty="og:image")[^>]*>/giu;
const IMAGE_PATH = /\bcontent="(?<path>\/(?!\/)[^"]*)"/u;

function attribute(raw: string): string {
	return raw.replaceAll('"', "&quot;");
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
	const recorded = ` data-default="${attribute(found === null ? "" : value(found))}"`;
	const marked = own[0].replace(/^<(?:title|meta)\b/iu, (opening) => `${opening}${recorded}`);
	return {
		pageHead: `${pageHead.slice(0, own.index)}${marked}${pageHead.slice(own.index + own[0].length)}`,
		templateHead: found === null ? templateHead : `${templateHead.slice(0, found.index)}${templateHead.slice(found.index + found[0].length)}`,
	};
}

export function namesImagePath(pageHead: string): boolean {
	return [...pageHead.matchAll(IMAGE)].some(([meta]) => IMAGE_PATH.test(meta));
}

// A link preview fetches its image from wherever the page was shared, so a path becomes an address under the app's origin.
export function prerenderedHead(templateHead: string, pageHead: string, origin: string | undefined) {
	const titled = replaced(templateHead, pageHead, TITLE, (found) => found.groups?.text ?? "");
	const described = replaced(titled.templateHead, titled.pageHead, DESCRIPTION, (found) => contentOf(found[0]));
	const addressed =
		origin === undefined
			? described.pageHead
			: described.pageHead.replace(IMAGE, (meta) =>
					meta.replace(IMAGE_PATH, (_content, path: string) => `content="${attribute(new URL(path, origin).href)}"`),
				);
	return { pageHead: addressed, templateHead: described.templateHead };
}
