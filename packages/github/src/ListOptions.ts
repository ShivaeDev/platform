import type { Effect } from "effect";
import type { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";

export interface ListOptions<E = ServiceUnavailable> {
	readonly arrayKey?: string | undefined;
	readonly beforeRequest?: (resource: string) => Effect.Effect<void, E>;
	readonly onDecodeError?: "fail" | "skip" | undefined;
	readonly responseByteLimit?: number | undefined;
}
