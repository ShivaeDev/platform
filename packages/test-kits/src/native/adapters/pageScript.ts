import { Effect } from "effect";
import type { UpdatePlugins } from "@shivaedev/native/client/parts/UpdatePlugins.ts";
import type { UpdaterState } from "#native/UpdaterState.ts";

const UNSEALED = { checksum: "0".repeat(512), sessionKey: `${"A".repeat(22)}==:${"A".repeat(342)}==` };

export interface ScriptInstall {
	// The version the script gives the page, or that of another page the host published.
	readonly label: string | { readonly of: string };
	readonly sealed: boolean;
	readonly starts?: boolean;
}

// A script in the page that calls the plugin itself, as an injected one would: it downloads a page that the host published, under a label
// it chooses, with the seal that the release gave or with one of its own, and starts it unless told otherwise.
export function pageScript(state: UpdaterState, updater: UpdatePlugins["updater"]) {
	function publishedAs(name: string) {
		return [...state.published].find(([, page]) => page.name === name) ?? [];
	}
	return (name: string, { label, sealed, starts = true }: ScriptInstall) => {
		const [url, page] = publishedAs(name);
		const version = typeof label === "string" ? label : publishedAs(label.of)[1]?.version;
		if (url === undefined || page === undefined || version === undefined) {
			return Effect.die(new Error(`The host published no page called ${name}`));
		}
		const seal = sealed ? { checksum: page.checksum, sessionKey: page.sessionKey } : UNSEALED;
		return Effect.tryPromise(async () => {
			const { id } = await updater.download({ ...seal, url, version });
			if (starts) {
				await updater.set({ id });
			}
		}).pipe(
			Effect.as(starts ? ("installed" as const) : ("downloaded" as const)),
			Effect.orElseSucceed(() => "refused" as const),
		);
	};
}
