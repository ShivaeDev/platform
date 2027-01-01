import { defineService } from "@shivaedev/service/defineService.ts";
import { boundsOfDay } from "#server/account-clock/boundsOfDay.ts";
import { dayOfMoment } from "#server/account-clock/dayOfMoment.ts";
import { days } from "#server/account-clock/days.ts";
import { today } from "#server/account-clock/today.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";

export const AccountClock = defineService({
	id: "@shivaedev/identity/AccountClock",
	methods: () => ({ boundsOfDay, dayOfMoment, days, today }),
	requires: [AccountPreferencesStore],
});
