export function corsResponse(response: { readonly headers: Headers; readonly status: number }) {
	return {
		credentials: response.headers.get("access-control-allow-credentials"),
		headers: response.headers.get("access-control-allow-headers"),
		methods: response.headers.get("access-control-allow-methods"),
		origin: response.headers.get("access-control-allow-origin"),
		status: response.status,
	};
}
