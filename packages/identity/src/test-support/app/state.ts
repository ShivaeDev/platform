import type { AuthEmail } from "#server/better-auth/emails.ts";
import type { AppOptions } from "#test/app/database.ts";
import type { GitHub } from "#test/app/gitHub.ts";
import { type HoldPoints, holdPoints } from "#test/app/held.ts";
import type { Host } from "#test/app/host.ts";
import type { Account } from "#test/app/people.ts";
import { type AppSettings, appSettings } from "#test/app/settings.ts";

export interface State {
	readonly accounts: Map<string, Account>;
	gitHub?: GitHub;
	readonly holds: HoldPoints;
	host?: Host;
	readonly mail: { down: boolean; readonly messages: AuthEmail[] };
	readonly resets: { readonly steps: string[]; readonly tokens: Map<string, string> };
	secondHost?: Host;
	readonly settings: AppSettings;
}

export function started(state: State) {
	if (state.host === undefined) {
		throw new Error("The app has not started");
	}
	return state.host;
}

export function newState(base: AppOptions): State {
	return {
		accounts: new Map(),
		holds: holdPoints(),
		mail: { down: false, messages: [] },
		resets: { steps: [], tokens: new Map() },
		settings: appSettings(base),
	};
}
