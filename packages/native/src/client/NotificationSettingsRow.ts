import { createElement, type ReactNode } from "react";
import { PhoneSettingsRow } from "#client/news/PhoneSettingsRow.tsx";

// Opens the phone's own settings for the app's notifications, once the person was asked for them.
export function NotificationSettingsRow(): ReactNode {
	return createElement(PhoneSettingsRow);
}
