import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { AccountPreferences } from "#AccountPreferences.ts";
import { payloadPrivacy } from "#test/payloadPrivacy.ts";

payloadPrivacy.it("saving account preferences masks the account's locale and timezone but keeps its units", [], function* ({ maskedPayloadFields }) {
	yield* outcomes([["set", () => maskedPayloadFields(AccountPreferences, "set", ["locale", "timezone", "units"]), ["locale", "timezone"]]]);
});
