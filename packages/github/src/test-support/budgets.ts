import * as HttpStatus from "effect/http/HttpStatus";
import type { FakeHttpReply } from "@shivaedev/test-story/server/fakeHttpService.ts";

export type Resource = "core" | "graphql" | "search";

const LIMITS = { core: 5000, graphql: 5000, search: 30 };

// GitHub counts each budget by itself and fills it again when its time comes.
export function budgets(now: () => number) {
	const spentUntil = new Map<Resource, number>();
	return {
		exhaust: (resource: Resource, until: number) => {
			spentUntil.set(resource, until);
		},
		spend: (resource: Resource, reply: () => FakeHttpReply): FakeHttpReply => {
			const limit = LIMITS[resource];
			const until = spentUntil.get(resource) ?? 0;
			const spent = now() < until;
			const headers = {
				"x-ratelimit-limit": String(limit),
				"x-ratelimit-remaining": String(spent ? 0 : limit - 1),
				"x-ratelimit-reset": String(spent ? until : 3600),
				"x-ratelimit-resource": resource,
				"x-ratelimit-used": String(spent ? limit : 1),
			};
			if (spent) {
				return { body: { message: "API rate limit exceeded for installation" }, headers, status: HttpStatus.fromLiteral("Forbidden") };
			}
			const answer = reply();
			return { ...answer, headers: { ...headers, ...answer.headers } };
		},
	};
}
