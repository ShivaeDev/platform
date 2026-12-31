import { Effect } from "effect";
import type { AppPart } from "@shivaedev/client/ui/AppPart.ts";
import type { AppClient } from "@shivaedev/client/ui/connect.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { Phones } from "@shivaedev/push/generated/Phones.ts";
import { phoneSettings } from "#client/phoneSettings.ts";
import { pushPermission } from "#client/pushPermission.ts";

// The host has to hear of the phone again at each start and after each sign-in, because a new password removes it there.
export function phonesPart(phones: ContractClient<typeof Phones>, { runtime }: Pick<AppClient, "runtime">): Required<AppPart> {
	return {
		beforeSignOut: runtime.fn<void>()((_, get) => {
			const permission = get(pushPermission);
			return permission.status === "on" ? phones.forget.run({ token: permission.registration.token }) : Effect.void;
		}),
		warm: [
			runtime.atom((get) => {
				const permission = get(pushPermission);
				return permission.status === "on" ? phones.register.run(permission.registration) : Effect.void;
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
