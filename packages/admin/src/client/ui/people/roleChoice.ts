import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Select } from "@shivaedev/kit/Select.ts";
import { nameTitle } from "#client/nameTitle.ts";
import { ROLE_REFUSALS } from "#client/refusalText.ts";
import type { UsersClient } from "#client/ui/people/list.ts";
import type { PersonDetail } from "#users/List.ts";

export function roleChoice<M>(h: Html.H<M>, users: UsersClient, { roles, user }: PersonDetail) {
	return Select(
		h,
		`Role for ${user.email}`,
		roles.map((role) => [role, nameTitle(role)]),
		{ label: "hidden", runs: (role) => send(users.changeRole, { role, userId: user.id }, { failures: ROLE_REFUSALS }), value: user.role },
	);
}
