import type { FakeHttpReply, FakeHttpRequest, FakeHttpRoute } from "@shivaedev/test-story/server/fakeHttpService.ts";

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

export function botRequest(request: FakeHttpRequest) {
	return request.headers.authorization === "Bot story-discord-token";
}

export function botRoute(route: FakeHttpRoute): FakeHttpRoute {
	return { ...route, guard: botRequest };
}
