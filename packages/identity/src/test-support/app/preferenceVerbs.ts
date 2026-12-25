import { Effect } from "effect";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import type { AccountPreferenceValues } from "#accountPreferenceValues.ts";
import type { Caller, Callers } from "#test/app/callers.ts";
import { client } from "#test/app/clients.ts";
import type { Host } from "#test/app/host.ts";

type Values = typeof AccountPreferenceValues.Type;

export function preferenceVerbs(host: Host, { headersOf, words }: Callers, tell: (line: string) => void) {
	return {
		movesTo: (name: string, timezone: string) => {
			tell(`${name} changes the timezone in the settings to ${timezone}`);
			return Effect.flatMap(client(host, headersOf({ cookie: name })), (rpc) =>
				rpc("identity.accountPreferences.set", { locale: "en-US", timezone, units: "imperial" }),
			);
		},
		preferencesOf: (caller: Caller) =>
			answered(Effect.flatMap(client(host, headersOf(caller)), (rpc) => rpc("identity.accountPreferences.get", undefined))),
		savesPreferences: (caller: Caller, values: Values) => {
			tell(`${words(caller)} saves ${JSON.stringify(values)}`);
			return answered(Effect.flatMap(client(host, headersOf(caller)), (rpc) => Effect.as(rpc("identity.accountPreferences.set", values), "saved")));
		},
	};
}
