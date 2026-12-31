export function hasSessionCookie(headers: Headers, cookieName: string): boolean {
	return (
		headers
			.get("cookie")
			?.split(";")
			.some((cookie) => cookie.trim().startsWith(`${cookieName}=`)) === true
	);
}

export function sessionHeaders(headers: Headers, cookieName: string): Headers {
	const result = new Headers(headers);
	if (hasSessionCookie(headers, cookieName)) {
		result.delete("authorization");
	} else if (/^bearer\s/iu.test(headers.get("authorization") ?? "")) {
		result.delete("cookie");
	}
	return result;
}
