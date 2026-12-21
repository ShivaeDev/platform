import { Effect } from "effect";
import type { Rpc, RpcGroup } from "effect/rpc";
import { schemaSensitiveKeys } from "@shivaedev/errors/schemaSensitiveKeys.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

// The host masks the fields this policy names in every log and error report of the operation, and the payload whole.
export const payloadPrivacy = storyKit({
	create: () => ({}),
	name: "payload privacy of the package's operations",
	stages: [],
	verbs: (_state, story) => ({
		maskedLogFields: <R extends Rpc.Any>(module: RpcGroup.RpcGroup<R>, operation: string, fields: readonly string[]) => {
			story.tell(`the host compiles the redaction policy of ${operation}`);
			return Effect.map(schemaSensitiveKeys(module), (policy) => {
				const rpc = [...module.requests.values()].find(({ _tag }) => _tag.endsWith(`.${operation}`));
				return rpc === undefined ? `no operation ${operation}` : fields.filter(policy.forRpc(rpc._tag));
			});
		},
	}),
});
