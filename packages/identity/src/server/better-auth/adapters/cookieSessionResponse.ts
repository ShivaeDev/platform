import { Result } from "effect";

export async function cookieSessionResponse(response: Response): Promise<Response> {
	const headers = new Headers(response.headers);
	headers.delete("set-auth-token");
	const exposed = headers.get("access-control-expose-headers");
	if (exposed !== null) {
		headers.set(
			"access-control-expose-headers",
			exposed
				.split(",")
				.filter((header) => header.trim().toLowerCase() !== "set-auth-token")
				.join(","),
		);
	}
	const init = { headers, status: response.status, statusText: response.statusText };
	if ((response.status >= 300 && response.status < 400) || response.body === null || !headers.get("content-type")?.includes("application/json")) {
		return new Response(response.body, init);
	}
	// No token is no secret: `null` tells a sign-up that must confirm its address from one that is signed in.
	const bytes = await response.arrayBuffer();
	const body = Result.try((): unknown =>
		JSON.parse(new TextDecoder().decode(bytes), (key, value: unknown) => (key === "token" && value !== null ? undefined : value)),
	);
	if (Result.isFailure(body)) {
		return new Response(bytes, init);
	}
	headers.delete("content-length");
	return Response.json(body.success, init);
}
