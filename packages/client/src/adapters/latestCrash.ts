import { SecureRandom } from "effect/crypto";

let latest: string | undefined;

// Names a crash for the report that goes to the host and for what somebody writes about it. It belongs to the page, as the steps before it do.
export function nameCrash(): string {
	latest = SecureRandom.uuidV4Unsafe();
	return latest;
}

export function latestCrash(): string | undefined {
	return latest;
}
