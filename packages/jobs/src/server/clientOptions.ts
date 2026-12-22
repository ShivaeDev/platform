export interface ClientOptions {
	readonly clock?: Clock;
	readonly connectionString: string;
	readonly idleTimeoutMillis: number;
	readonly max?: number;
	readonly maxLifetimeSeconds: number;
	readonly migrate?: boolean;
	readonly schema?: string;
	readonly useListenNotify: true;
}

export interface Clock {
	clearInterval: (handle: unknown) => void;
	clearTimeout: (handle: unknown) => void;
	now: () => number;
	setInterval: (fn: () => void, ms: number) => unknown;
	setTimeout: (fn: () => void, ms: number) => unknown;
}

export interface StopOptions {
	timeout?: number;
}
