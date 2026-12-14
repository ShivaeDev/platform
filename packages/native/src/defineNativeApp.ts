import { Schema } from "effect";
import type { DeclaredApp } from "#DeclaredApp.ts";
import { NativeApp, type PartName, STRICTLY } from "#NativeApp.ts";

const decode = Schema.decodeUnknownSync(NativeApp, STRICTLY);

export function defineNativeApp<TPart extends PartName = never>(app: DeclaredApp<TPart>): DeclaredApp<TPart> {
	decode(app);
	return app;
}
