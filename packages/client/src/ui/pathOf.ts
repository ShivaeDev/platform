// The address without what it asks for.
export function pathOf(url: string) {
	return url.split(/[?#]/u, 1)[0];
}
