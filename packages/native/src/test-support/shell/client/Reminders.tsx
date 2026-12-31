import { SettingsGroup } from "@shivaedev/react/client/settingsRows.ts";
import { NotificationRow } from "#client/NotificationRow.ts";
import { NotificationSettingsRow } from "#client/NotificationSettingsRow.ts";

// A list of the app's own that has a kind of news among its rows.
export function Reminders() {
	return (
		<main>
			<h1>Your reminders</h1>
			<SettingsGroup>
				<NotificationRow kind="reminders" />
				<p>Every morning at eight</p>
				<NotificationSettingsRow />
			</SettingsGroup>
		</main>
	);
}
