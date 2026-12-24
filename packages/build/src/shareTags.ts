import type { RenderedPage } from "#prerenderedDocuments.ts";

// The app's address is known where the app runs and not where it is built, so the host puts it in this place.
export const ORIGIN = "%PUBLIC_ORIGIN%";
export const PICTURE_SIZE = { height: 630, width: 1200 };

export function addressOf(path: string): string {
	return attribute(`${ORIGIN}${encodeURI(path)}`);
}

function attribute(text: string): string {
	return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
}

function metaTag(key: "name" | "property", name: string, content: string): string {
	return `<meta content="${attribute(content)}" ${key}="${name}"/>`;
}

export function pictureTags({ address, alt }: { readonly address: string; readonly alt: string }): string {
	return [
		metaTag("property", "og:image", `${ORIGIN}${address}`),
		metaTag("property", "og:image:width", `${PICTURE_SIZE.width}`),
		metaTag("property", "og:image:height", `${PICTURE_SIZE.height}`),
		metaTag("property", "og:image:alt", alt),
		metaTag("name", "twitter:card", "summary_large_image"),
	].join("");
}

export function wordTags({ description, name }: { readonly description: string | undefined; readonly name: string }): string {
	return [metaTag("property", "og:title", name), ...(description === undefined ? [] : [metaTag("property", "og:description", description)])].join("");
}

// A page has one address of its own. An invitation has one per code, which no search engine may keep.
export function shareTags(
	page: Pick<RenderedPage, "kind" | "path">,
	picture: { readonly address: string; readonly alt: string } | undefined,
): string {
	const address = addressOf(page.path);
	const place =
		page.kind === "invitation"
			? [metaTag("name", "robots", "noindex")]
			: [`<link href="${address}" rel="canonical"/>`, metaTag("property", "og:url", address)];
	return [...place, ...(picture === undefined ? [] : [pictureTags(picture)])].join("");
}
