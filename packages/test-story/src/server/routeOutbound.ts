import * as Effect from "effect/Effect";
import { installOutbound } from "#server/adapters/installOutbound.ts";

export function routeOutbound(routes: Readonly<Record<string, string>>) {
	return Effect.acquireRelease(installOutbound(routes), (restore) => Effect.sync(restore)).pipe(Effect.asVoid);
}
