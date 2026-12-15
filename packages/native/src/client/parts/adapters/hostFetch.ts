// The page's own fetch, which a story replaces with the host it serves.
export function hostFetch(url: string, init: RequestInit): Promise<Response> {
	return fetch(url, init);
}
