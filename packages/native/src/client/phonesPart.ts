import { Effect } from "effect";
import type { AppPart } from "@shivaedev/client/ui/AppPart.ts";
import type { AppClient } from "@shivaedev/client/ui/connect.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { connectionRenewals } from "@shivaedev/contract/renewConnection.ts";
import { backoff } from "@shivaedev/errors/backoff.ts";
import type { Phones } from "@shivaedev/push/generated/Phones.ts";
import { phoneSettings } from "#client/phoneSettings.ts";
import { pushPermission } from "#client/pushPermission.ts";

// Until the host has it, the phone looks turned on and nothing arrives.
const untilTheHostHears = backoff("1 second", "30 seconds");

// The host has to hear of the phone again at each start, after each sign-in and with each new session, because a new
// password removes it there.
export function phonesPart(
	phones: ContractClient<typeof Phones>,
	{ runtime }: Pick<AppClient, "runtime">,
): Required<Pick<AppPart, "beforeSignOut" | "warm">> {
	return {
		beforeSignOut: runtime.fn<void>()((_, get) => {
			const permission = get(pushPermission);
			return permission.status === "on" ? phones.forget.run({ token: permission.registration.token }) : Effect.void;
		}),
		warm: [
			runtime.atom((get) => {
				get(connectionRenewals);
				const permission = get(pushPermission);
				return permission.status === "on" ? Effect.retry(phones.register.run(permission.registration), untilTheHostHears) : Effect.void;
			}),
			runtime.atom((get) => {
				const listKinds = get(phoneSettings)?.listKinds;
				if (listKinds === undefined || get(pushPermission).status !== "on") {
					return Effect.void;
				}
				return Effect.flatMap(phones.news.run(), (news) =>
					listKinds(news.map(({ kind, label, quiet, sound }) => ({ kind, label, quiet, ...(sound === null ? {} : { sound }) }))),
				);
			}),
		],
	};
}
