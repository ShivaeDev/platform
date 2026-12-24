import { Option } from "effect";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { InboxPage } from "#admin/InboxPage.ts";
import { EntryCard } from "#client/admin/EntryCard.tsx";

export function AboutError({ errorId }: { readonly errorId: string }) {
	const { data } = useQuery(useClient(InboxPage.contract).aboutErrors.query());
	const entries = Option.getOrElse(data, () => []).filter((entry) => entry.errorId === errorId);
	if (entries.length === 0) {
		return null;
	}
	return (
		<ul aria-label="What people wrote about it" className="grid min-w-0 gap-3">
			{entries.map((entry) => (
				<EntryCard entry={entry} key={entry.id} />
			))}
		</ul>
	);
}
