export type QueuePolicy = "standard" | "singleton" | "stately" | "exclusive";

export interface QueueOptions {
	expireInSeconds?: number;
	readonly policy?: QueuePolicy;
	retryBackoff?: boolean;
	retryDelay?: number;
	retryDelayMax?: number;
	retryLimit?: number;
}
