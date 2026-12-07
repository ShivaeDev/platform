import { HashMap, Option, Ref } from "effect";

export interface RestLimits {
	// Discord names the shared bucket behind a route only in a response header, so the first answer teaches the route its bucket.
	readonly buckets: HashMap.HashMap<string, string>;
	readonly globalReset: number;
	readonly resets: HashMap.HashMap<string, number>;
}

export const initialize = Ref.make<RestLimits>({ buckets: HashMap.empty(), globalReset: 0, resets: HashMap.empty() });

export function bucketKey(limits: RestLimits, route: string, major: string) {
	return `${Option.getOrElse(HashMap.get(limits.buckets, route), () => route)}:${major}`;
}

export function blockUntil(limits: RestLimits, route: string, major: string, reset: number): RestLimits {
	return { ...limits, resets: HashMap.set(limits.resets, bucketKey(limits, route, major), reset) };
}
