import { Effect, Option } from "effect";
import type { Rpc } from "effect/rpc";
import { querySubscription } from "@shivaedev/contract/querySubscription.ts";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import type { QueryReference } from "@shivaedev/contract/serverMetadata.ts";
import { Identity } from "#identity.ts";
import { SessionRecheck } from "#server/SessionRecheck.ts";

export const resolveChanges = Effect.fnUntraced(function* (rpc: Rpc.Any, reference: QueryReference) {
	const identity = yield* Effect.serviceOption(Identity);
	const current = yield* CurrentViewer;
	const subscription = yield* querySubscription(
		rpc,
		reference,
		Option.orElse(identity, () => current),
	);
	return { ...subscription, refresh: yield* SessionRecheck };
});
