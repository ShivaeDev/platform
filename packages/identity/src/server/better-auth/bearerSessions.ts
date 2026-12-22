import type { BetterAuthOptions } from "better-auth";
import { bearer } from "better-auth/plugins/bearer";

export function withBearerSessions<TOptions extends BetterAuthOptions>(options: TOptions, enabled: boolean): TOptions {
	return enabled ? { ...options, plugins: [...(options.plugins ?? []), bearer({ requireSignature: true })] } : options;
}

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
