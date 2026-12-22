import { Effect } from "effect";
import type { UpdatePlugins } from "@shivaedev/native/client/parts/UpdatePlugins.ts";
import type { UpdaterState } from "#native/UpdaterState.ts";

const UNSEALED = { checksum: "0".repeat(512), sessionKey: `${"A".repeat(22)}==:${"A".repeat(342)}==` };
const NEWER_THAN_ANY = `0.0.0+9999999999-${"f".repeat(64)}`;

// A script in the page that calls the plugin itself, as an injected one would: it downloads a page that the host published, as the newest
// of all and with a seal of its own.
export function pageScript(state: UpdaterState, updater: UpdatePlugins["updater"]) {
	return (name: string) => {
		const [url] = [...state.published].find(([, page]) => page.name === name) ?? [];
		if (url === undefined) {
			return Effect.die(new Error(`The host published no page called ${name}`));
		}
		return Effect.tryPromise(() => updater.download({ ...UNSEALED, url, version: NEWER_THAN_ANY })).pipe(
			Effect.as("downloaded" as const),
			Effect.orElseSucceed(() => "refused" as const),
		);
	};
}
