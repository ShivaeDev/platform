// Marginalia, client/settings/TimeZoneSheet.tsx. More than four hundred places, saved once somebody picks one.
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Combobox } from "#Combobox.ts";
import { api } from "#test/uses/api.ts";

const ZONES = Intl.supportedValuesOf("timeZone");

export function TimeZone<M>(h: Html.H<M>, { zone }: { readonly zone: string }) {
	return Combobox(
		h,
		"Time zone",
		ZONES.map((each) => [each, each.replace(/^.*\//u, "").replaceAll("_", " "), each.replace(/\/.*$/u, "")]),
		{ hint: "Your days begin and end there", runs: (to) => send(api.settings.timeZone, { zone: to }), value: zone },
	);
}
