import type { GenericEndpointContext } from "better-auth";
import { Option, Schema } from "effect";
import { presentSession } from "#server/better-auth/adapters/presentSession.ts";

const Present = Schema.Struct({ user: Schema.Struct({ id: Schema.String, isAnonymous: Schema.optionalKey(Schema.NullOr(Schema.Boolean)) }) });
const present = Schema.decodeUnknownOption(Present);

// Who is signed in with an account of their own. A guest has none yet.
export async function memberHere(ctx: Pick<GenericEndpointContext, "context" | "headers">) {
	return present(await presentSession(ctx)).pipe(
		Option.map(({ user }) => user),
		Option.filter(({ isAnonymous }) => isAnonymous !== true),
	);
}
