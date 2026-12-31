import { Effect } from "effect";
import type { VisitorAuth } from "@shivaedev/client/ui/visitor.ts";
import { mountedApp } from "@shivaedev/test-kits/ui/mountedApp.ts";
import { standInSite } from "#test/ui/standInSite.ts";

export const areaByEffect = Effect.fnUntraced(function* (auth: VisitorAuth, path: string, hasArea: boolean) {
	return yield* mountedApp(standInSite(auth, hasArea), path);
});
