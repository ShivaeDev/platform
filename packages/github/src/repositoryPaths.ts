export type Query = Readonly<Record<string, string | number | boolean | undefined>>;

export function repository(owner: string, repo: string) {
	return `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
}

export function pathWithQuery(path: string, values: Query = {}) {
	const query = new URLSearchParams({ "per_page": "100" });
	for (const [key, value] of Object.entries(values)) {
		if (value !== undefined) {
			query.set(key, String(value));
		}
	}
	return `${path}?${query}`;
}
