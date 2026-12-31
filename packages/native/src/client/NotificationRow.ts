import { createElement, type ReactNode } from "react";
import { NamedKindRow } from "#client/news/NamedKindRow.tsx";

// One kind of news in a list of the app's own. It shows nothing on the web, and nothing where Android's own settings are all there is to choose.
export function NotificationRow(props: { readonly kind: string }): ReactNode {
	return createElement(NamedKindRow, props);
}
