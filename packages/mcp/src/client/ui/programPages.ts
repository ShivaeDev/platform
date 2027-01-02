import { onDemand } from "@shivaedev/client/ui/onDemand.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import type { ConsentPowers } from "#client/ui/consentScreen.ts";
import { programRoutes } from "#client/ui/programRoutes.ts";

const Consent = { path: programRoutes.ConsentPage.path, title: "Connect a program", who: "signedIn" } as const;
const Connected = { path: programRoutes.ConnectedAppsPage.path, title: "Connected programs", who: "signedIn" } as const;

// The page where a person lets a program use the app as them, and the one where they see and disconnect those programs.
export function programPages({ can = [] }: ConsentPowers = {}) {
	return {
		ConnectedAppsPage: onDemand({
			...Connected,
			load: () => import("#client/ui/connectedAppsScreen.ts"),
			page: ({ connectedAppsScreen }) => page(Connected.path, { title: Connected.title, view: connectedAppsScreen, who: Connected.who }),
		}),
		ConsentPage: onDemand({
			...Consent,
			load: () => import("#client/ui/consentScreen.ts"),
			page: ({ consentScreen }) => {
				const Screen = consentScreen({ can });
				return page(Consent.path, { title: Consent.title, view: (h) => Screen(h, {}), who: Consent.who });
			},
		}),
	};
}
