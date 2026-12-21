import { Context } from "effect";
import { isSensitiveKey, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";

export interface HostRedactionPolicy extends SensitiveKey {
	readonly forRpc?: (tag: string | undefined) => SensitiveKey;
}
// A payload repeats what the visitor typed under keys no policy can name, so diagnostics keep only that the payload was there.
export function redactionForRpc(policy: HostRedactionPolicy, tag: unknown): SensitiveKey {
	const sensitive = policy.forRpc?.(typeof tag === "string" ? tag : undefined) ?? policy;
	return (key) => key === "rpc.payload" || sensitive(key);
}
export const RedactionPolicy = Context.Reference<HostRedactionPolicy>("@shivaedev/server/RedactionPolicy", { defaultValue: () => isSensitiveKey });
