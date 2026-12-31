import { defineService } from "@shivaedev/service/defineService.ts";
import { capture } from "#server/account-preferences/capture.ts";
import { DayStart } from "#server/account-preferences/DayStart.ts";
import { get } from "#server/account-preferences/get.ts";
import { initialize } from "#server/account-preferences/initialize.ts";
import { PastZoneRows } from "#server/account-preferences/PastZoneRows.ts";
import { AccountPreferenceRows } from "#server/account-preferences/Rows.ts";
import { set } from "#server/account-preferences/set.ts";

export const AccountPreferencesStore = defineService({
	id: "@shivaedev/identity/AccountPreferencesStore",
	initialize,
	methods: (dayStart) => ({ capture, get: get(dayStart), set }),
	requires: [AccountPreferenceRows, PastZoneRows, DayStart],
});
