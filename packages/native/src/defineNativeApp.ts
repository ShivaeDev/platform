import { Schema } from "effect";
import { NativeApp } from "#NativeApp.ts";

const decode = Schema.decodeUnknownSync(NativeApp, { errors: "all", onExcessProperty: "error" });

export function defineNativeApp(app: NativeApp): NativeApp {
	return decode(app);
}
