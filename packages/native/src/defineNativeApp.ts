import { Schema } from "effect";
import type { DeclaredApp } from "#DeclaredApp.ts";
import { NativeApp, type PartName, STRICTLY } from "#NativeApp.ts";
import { pageHost } from "#pageHost.ts";

const decode = Schema.decodeUnknownSync(NativeApp, STRICTLY);

// Inside a development build the app's origin is the host that build is for, so the page cannot talk to two hosts at once.
export function defineNativeApp<TPart extends PartName = never>(app: DeclaredApp<TPart>): DeclaredApp<TPart> {
	decode(app);
	const host = pageHost();
	return host === undefined ? app : { ...app, origin: host };
}
