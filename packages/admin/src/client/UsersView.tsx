import { Option } from "effect";
import type { UserCursor } from "@shivaedev/identity/users.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { Pager } from "#client/Pager.ts";
import { UsersTable } from "#client/UsersTable.tsx";
import { usePages } from "#client/usePages.ts";
import { UsersPage } from "#users/Page.ts";

export function UsersView() {
	const { at, paging } = usePages<typeof UserCursor.Type>();
	const people = useQuery(useClient(UsersPage.contract).list.query({ ...at, limit: 20 }));
	return (
		<section aria-label="People" className="space-y-4">
			<QueryView content={(data) => <UsersTable data={data} />} query={people} />
			<nav aria-label="More people" className="mt-4 flex flex-wrap gap-3">
				<Pager
					{...paging}
					next={Option.flatMap(people.data, ({ next }) => next)}
					nextLabel="Next people"
					pending={people.pending}
					previousLabel="Previous people"
				/>
			</nav>
		</section>
	);
}
