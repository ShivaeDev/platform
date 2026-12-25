import { Option } from "effect";
import { useState } from "react";
import type { UserCursor } from "@shivaedev/identity/users.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { Pager } from "#client/Pager.ts";
import { UsersTable } from "#client/UsersTable.tsx";
import { UsersPage } from "#users/Page.ts";

export function UsersView() {
	const [cursors, setCursors] = useState<readonly (typeof UserCursor.Type)[]>([]);
	const cursor = cursors.at(-1);
	const people = useQuery(useClient(UsersPage.contract).list.query({ ...(cursor === undefined ? {} : { cursor }), limit: 20 }));
	return (
		<section aria-label="People" className="space-y-4">
			<QueryView content={(data) => <UsersTable data={data} />} query={people} />
			<nav aria-label="More people" className="mt-4 flex flex-wrap gap-3">
				<Pager
					change={setCursors}
					cursors={cursors}
					next={Option.flatMap(people.data, ({ next }) => next)}
					nextLabel="Next people"
					pending={people.pending}
					previousLabel="Previous people"
				/>
			</nav>
		</section>
	);
}
