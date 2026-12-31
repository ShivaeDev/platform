import type { Html } from "effect/ui/html";
import type { Titled } from "@shivaedev/client/ui/PageDefinition.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { appName } from "#client/ui/appName.ts";
import { ConnectedPrograms } from "#client/ui/ConnectedPrograms.ts";

export function connectedAppsScreen<M>(h: Html.H<M>, { title }: Titled) {
	return h.main(
		h.h1(title),
		Stack(h).children(
			h.p(`An assistant such as Claude can use ${appName()} as you. Add a connector with this address to it, and it asks you to sign in.`),
			ConnectedPrograms(h),
		),
	);
}
