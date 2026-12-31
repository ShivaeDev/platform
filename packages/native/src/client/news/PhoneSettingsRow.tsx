import { useAtomValue } from "@effect/atom-react";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { SettingsRow } from "@shivaedev/react/client/settingsRows.ts";
import { openPhoneSettings, phoneSettings } from "#client/phoneSettings.ts";
import { pushPermission } from "#client/pushPermission.ts";

export function PhoneSettingsRow() {
	const { status } = useAtomValue(pushPermission);
	const settings = useAtomValue(phoneSettings);
	const { dispatch, pending } = useAction(openPhoneSettings);
	if (settings === undefined || !(status === "on" || status === "denied")) {
		return null;
	}
	const label = status === "denied" ? "Allow notifications in the phone’s settings" : "More in the phone’s settings";
	return <SettingsRow busy={pending} label={label} onPress={() => dispatch()} />;
}
