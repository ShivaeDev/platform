import type { Html } from "effect/ui/html";
import type { Titled } from "@shivaedev/client/ui/PageDefinition.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { appName } from "#client/ui/appName.ts";
import { ConnectedPrograms } from "#client/ui/ConnectedPrograms.ts";
import { PAGE_HEADING, pageColumn } from "#client/ui/pageColumn.ts";

export function connectedAppsScreen<M>(h: Html.H<M>, { title }: Titled) {
	return pageColumn(h, "42rem").children(
		Stack(h).children(
			h.h1.style(PAGE_HEADING).children(title),
			h.p(`An assistant such as Claude can use ${appName()} as you. Add a connector with this address to it, and it asks you to sign in.`),
			ConnectedPrograms(h),
		),
	);
}
