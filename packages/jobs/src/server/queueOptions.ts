export type QueuePolicy = "standard" | "singleton" | "stately" | "exclusive";

export interface RetryOptions {
	expireInSeconds?: number;
	retryBackoff?: boolean;
	retryDelay?: number;
	retryDelayMax?: number;
	retryLimit?: number;
}

export interface QueueOptions extends RetryOptions {
	readonly policy?: QueuePolicy;
}
