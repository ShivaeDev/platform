import { Context } from "effect";
import { isSensitiveKey, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";

export interface HostRedactionPolicy extends SensitiveKey {
	readonly forRpc?: (tag: string | undefined) => SensitiveKey;
}
export function redactionForRpc(policy: HostRedactionPolicy, tag: unknown): SensitiveKey {
	return policy.forRpc?.(typeof tag === "string" ? tag : undefined) ?? policy;
}
// A payload repeats what the visitor typed under keys no policy can name, so a trace keeps only that the payload was there.
export function redactionForTrace(policy: HostRedactionPolicy, tag: unknown): SensitiveKey {
	const sensitive = redactionForRpc(policy, tag);
	return (key) => key === "rpc.payload" || sensitive(key);
}
export const RedactionPolicy = Context.Reference<HostRedactionPolicy>("@shivaedev/server/RedactionPolicy", { defaultValue: () => isSensitiveKey });
