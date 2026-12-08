import type { Schema } from "effect";

export interface Retryable {
	readonly isRetryable: boolean;
}
export type InfrastructureFailure = Retryable | Schema.SchemaError;

export function isRetryable(failure: unknown): failure is Retryable {
	return typeof failure === "object" && failure !== null && Reflect.get(failure, "isRetryable") === true;
}
