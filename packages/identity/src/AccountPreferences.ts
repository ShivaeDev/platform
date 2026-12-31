import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { AccountPreferenceValues } from "#accountPreferenceValues.ts";
import { identityAccountPreferencesWire } from "#generated/AccountPreferences.ts";
import { AccountClock } from "#server/account-clock/service.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";
import { Subject, selfSubject } from "#subject.ts";

// With today beside them, a page has one place to ask which day it is, and at the end of the day the server sends the next.
const GetPreferences = query("get", {
	*run() {
		const { id } = yield* Subject;
		return { ...(yield* (yield* AccountPreferencesStore).get(id)), today: yield* (yield* AccountClock).today(id) };
	},
});

const SetPreferences = command("set", {
	payload: AccountPreferenceValues.fields,
	*run(values) {
		const { id } = yield* Subject;
		yield* (yield* AccountPreferencesStore).set(id, values);
	},
});

export const AccountPreferences = defineModule({
	name: "identity.accountPreferences",
	operations: [GetPreferences, SetPreferences],
	subject: selfSubject,
	wire: identityAccountPreferencesWire,
});
