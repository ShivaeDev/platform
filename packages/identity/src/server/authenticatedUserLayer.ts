import { Context, Effect, Layer } from "effect";
import { AuthenticatedUser } from "#middleware.ts";
import { guarded, withPolicy } from "#server/guarded.ts";

export function authenticatedUserLayer() {
	return Layer.effect(AuthenticatedUser, withPolicy(guarded(() => Effect.succeed(Context.empty()))));
}
