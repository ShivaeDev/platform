import type { HttpClientResponse } from "effect/http";

export interface CachedResponse {
	readonly bytes: ArrayBuffer;
	readonly etag?: string | undefined;
	readonly headers: HttpClientResponse.HttpClientResponse["headers"];
	readonly status: HttpClientResponse.HttpClientResponse["status"];
}

export function revalidatedResponse(cached: CachedResponse, response: HttpClientResponse.HttpClientResponse): CachedResponse {
	return { ...cached, etag: response.headers.etag ?? cached.etag, headers: { ...cached.headers, ...response.headers }, status: response.status };
}

// Most addresses that name a commit are read once, and a server stays up for weeks, so the store is limited by its size in memory.
const KEPT_BYTES = 64 * 1024 * 1024;

export function responseCache() {
	const entries = new Map<string, CachedResponse>();
	let bytes = 0;
	function remove(key: string) {
		bytes -= entries.get(key)?.bytes.byteLength ?? 0;
		entries.delete(key);
	}
	return {
		get: (key: string) => entries.get(key),
		set(key: string, entry: CachedResponse) {
			remove(key);
			entries.set(key, entry);
			bytes += entry.bytes.byteLength;
			for (const oldest of entries.keys()) {
				if (bytes <= KEPT_BYTES) {
					return;
				}
				remove(oldest);
			}
		},
	};
}
