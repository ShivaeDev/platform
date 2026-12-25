import { Option, Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import type { Viewer } from "@shivaedev/contract/readPolicy.ts";
import { AccountPreferenceValues } from "#accountPreferenceValues.ts";
import { identityAccountPreferencesWire } from "#generated/AccountPreferences.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";
import { Subject, selfSubject } from "#subject.ts";

const preferences = collection("identity.accountPreferences", Schema.String);

function own(viewer: Option.Option<Viewer> = Option.none()) {
	return Option.toArray(viewer).map(({ id }) => preferences.item(id));
}

const GetPreferences = query("get", {
	reads: (_payload, viewer) => own(viewer),
	*run() {
		const { id } = yield* Subject;
		return yield* (yield* AccountPreferencesStore).get(id);
	},
});

const SetPreferences = command("set", {
	invalidates: (_payload, viewer) => own(viewer),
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
