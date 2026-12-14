import { Option, Schema } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { nativeHostname } from "#nativeHostname.ts";
import { GENERATED } from "#projects/capacitorConfig.ts";

const Config = Schema.fromJsonString(
	Schema.Struct({
		"//": Schema.optionalKey(Schema.String),
		appId: Schema.optionalKey(Schema.String),
		server: Schema.optionalKey(Schema.Struct({ hostname: Schema.optionalKey(Schema.String), url: Schema.optionalKey(Schema.String) })),
	}),
);

const decode = Schema.decodeOption(Config);

// The note that the configuration of a development build carries, or the host that Capacitor's live reload loads the page from.
export function developmentNote(text: string): Option.Option<string> {
	const { "//": note = "", server } = Option.getOrElse(decode(text), (): typeof Config.Type => ({}));
	if (server?.url !== undefined) {
		return Option.some(`The app loads its page from ${server.url}.`);
	}
	return note.startsWith(GENERATED) && note !== GENERATED ? Option.some(note.slice(GENERATED.length).trim()) : Option.none();
}

// What the configuration inside a signed app says otherwise than the declaration.
export function configProblems(text: string, app: NativeApp): readonly string[] {
	const { appId, server } = Option.getOrElse(decode(text), (): typeof Config.Type => ({}));
	const hostname = nativeHostname(app);
	return [
		...Option.toArray(developmentNote(text)),
		...(appId === app.id ? [] : [`its page belongs to the app ${appId} instead of ${app.id}`]),
		...(server?.hostname === hostname ? [] : [`its page has the origin of ${server?.hostname} instead of ${hostname}`]),
	];
}
