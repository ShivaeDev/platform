// A return location comes from the URL, so only a path on the app's own origin is followed; anything else lands on /.
export function returnPath(target: string, origin: string): string {
	if (!URL.canParse(target, origin)) {
		return "/";
	}
	const url = new URL(target, origin);
	const local = (url.protocol === "http:" || url.protocol === "https:") && url.origin === origin && !url.pathname.startsWith("//");
	return local ? `${url.pathname}${url.search}${url.hash}` : "/";
}
