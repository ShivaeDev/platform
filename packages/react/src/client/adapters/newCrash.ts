import { SecureRandom } from "effect/crypto";

export interface Crash {
	readonly id: string;
	sent: boolean;
}

export function newCrash(): Crash {
	return { id: SecureRandom.uuidV4Unsafe(), sent: false };
}
