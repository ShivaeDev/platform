import { Layer } from "effect";
import { UPDATE_FOLDER } from "#feed/PageRelease.ts";
import type { NativeApp } from "#NativeApp.ts";
import { associationRoutes } from "#server/associationRoutes.ts";
import { feedRoutes } from "#server/feed/routes.ts";

// Everything an installed app and its phone's system ask the host for. A part that is not declared adds no route.
export function nativeRoutes(app: NativeApp, updates: string = UPDATE_FOLDER) {
	return Layer.merge(associationRoutes(app), feedRoutes(app, updates));
}
