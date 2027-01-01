import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { AccountPreferences } from "@shivaedev/identity/generated/AccountPreferences.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { Row } from "@shivaedev/kit/Row.ts";

// Berlin and Paris share a name and a clock, so somebody from one has nothing to change in the other.
function nameOf(timeZone: string) {
	const parts = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "longGeneric" }).formatToParts();
	return parts.find(({ type }) => type === "timeZoneName")?.value ?? timeZone;
}

// For somebody who has moved, or who signed up on a computer with the wrong zone. It shows nothing while the device agrees with the account.
export const TimeZoneNote = part("TimeZoneNote", {
	contract: AccountPreferences,
	queries: ({ api }) => ({ saved: api.get.query() }),
	view: (h, { api, saved: { locale, timezone, units } }) => {
		const device = new Intl.DateTimeFormat().resolvedOptions().timeZone;
		const here = nameOf(device);
		const kept = nameOf(timezone);
		return (
			here !== kept
			&& Card(h).children(
				Row(h).children(
					h.p(`This device is on ${here}. Your days follow ${kept}. Days that are over stay as they are.`),
					Button(h, `Use ${here}`, { runs: send(api.set, { locale, timezone: device, units }), variant: "outline" }),
				),
			)
		);
	},
});
