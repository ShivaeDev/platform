import { createElement, type ReactNode } from "react";
import { NotificationPanel } from "#client/news/NotificationPanel.tsx";

// A switch for each kind of news that the app named in definePush, once this phone may show notifications. On the web it shows nothing.
export function NotificationSection(): ReactNode {
	return createElement(NotificationPanel);
}
