import type { FakeHttpReply, FakeHttpRequest, FakeHttpRoute } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { DiscordDirectory } from "#discord/directory.ts";

export function discordError(status: number, code: number, message: string): FakeHttpReply {
	return { body: { code, message }, status };
}

export function invalidForm() {
	return discordError(400, 50_035, "Invalid Form Body");
}

export function bounded(query: URLSearchParams, name: string, fallback: number, max: number) {
	const value = Number(query.get(name) ?? fallback);
	return Number.isInteger(value) && value >= 1 && value <= max ? value : undefined;
}

export function snowflakeOrder(left: string, right: string) {
	const difference = BigInt(left) - BigInt(right);
	if (difference === 0n) {
		return 0;
	}
	return difference < 0n ? -1 : 1;
}

export const MISSING_ACCESS = discordError(403, 50_001, "Missing Access");

export function botRoute(directory: Pick<DiscordDirectory, "tokens">, route: FakeHttpRoute): FakeHttpRoute {
	function botRequest(request: FakeHttpRequest) {
		const authorization = request.headers.authorization ?? "";
		return authorization.startsWith("Bot ") && directory.tokens.has(authorization.slice("Bot ".length));
	}
	return { ...route, guard: botRequest };
}
