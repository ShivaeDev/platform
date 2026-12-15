import { Option, Schema } from "effect";
import { pageVersion } from "#feed/PageVersion.ts";
import { pluginPublicKey } from "#feed/pluginPublicKey.ts";
import { UPDATER_SETTINGS } from "#feed/updaterSettings.ts";
import type { NativeApp } from "#NativeApp.ts";
import { nativeHostname } from "#nativeHostname.ts";
import { GENERATED } from "#projects/capacitorConfig.ts";

const Config = Schema.fromJsonString(
	Schema.Struct({
		"//": Schema.optionalKey(Schema.String),
		appId: Schema.optionalKey(Schema.String),
		plugins: Schema.optionalKey(
			Schema.Struct({ capacitorUpdater: Schema.optionalKey(Schema.Record(Schema.String, Schema.Unknown)) }).pipe(
				Schema.encodeKeys({ capacitorUpdater: "CapacitorUpdater" }),
			),
		),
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

function updaterProblems(settings: Readonly<Record<string, unknown>>, publicKey: string): readonly string[] {
	const wanted: Readonly<Record<string, unknown>> = { ...UPDATER_SETTINGS, publicKey: pluginPublicKey(publicKey) };
	const named = new Set([...Object.keys(wanted), ...Object.keys(settings).filter((name) => name !== "version")]);
	const wrong = [...named].filter((name) => settings[name] !== wanted[name]);
	return [
		...(wrong.length === 0
			? []
			: [`its updater's plugin is set up otherwise in ${wrong.join(", ")}, so it could take pages that the key did not sign or report to its maker`]),
		...(pageVersion(typeof settings.version === "string" ? settings.version : "").builtAt > 0
			? []
			: ["it does not know when its page was built, so it could not tell a newer one"]),
	];
}

// What the configuration inside a signed app says otherwise than the declaration.
export function configProblems(text: string, app: NativeApp): readonly string[] {
	const { appId, plugins, server } = Option.getOrElse(decode(text), (): typeof Config.Type => ({}));
	const hostname = nativeHostname(app);
	return [
		...Option.toArray(developmentNote(text)),
		...(appId === app.id ? [] : [`its page belongs to the app ${appId} instead of ${app.id}`]),
		...(app.parts?.updates === undefined ? [] : updaterProblems(plugins?.capacitorUpdater ?? {}, app.parts.updates.publicKey)),
		...(server?.hostname === hostname ? [] : [`its page has the origin of ${server?.hostname} instead of ${hostname}`]),
	];
}
