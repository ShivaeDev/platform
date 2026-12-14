import { Schema } from "effect";
import { NativeApp, STRICTLY } from "#NativeApp.ts";

const decode = Schema.decodeUnknownSync(NativeApp, STRICTLY);

export function defineNativeApp(app: NativeApp): NativeApp {
	return decode(app);
}
