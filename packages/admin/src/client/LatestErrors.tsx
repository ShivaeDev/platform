import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { Panel } from "#client/Panel.tsx";
import { Timestamp } from "#client/Timestamp.ts";
import { ErrorsPage } from "#errors/Page.ts";
import type { ErrorsRow } from "#errors/Row.ts";
import { ReadErrors } from "#permissions.ts";

export function LatestErrors() {
	const allowed = useCan();
	if (!allowed(ReadErrors)) {
		return null;
	}
	return <ErrorsPanel />;
}

function ErrorsPanel() {
	const errors = useQuery(useClient(ErrorsPage.contract).list.query());
	return (
		<Panel path={ErrorsPage.path} title="Failed lately">
			<QueryView content={(rows) => <LatestRows errors={rows.slice(0, 4)} />} query={errors} />
		</Panel>
	);
}

function LatestRows({ errors }: { readonly errors: readonly ErrorsRow[] }) {
	if (errors.length === 0) {
		return <p className="text-muted-foreground text-sm">Nothing failed.</p>;
	}
	return (
		<ul className="space-y-3 text-sm">
			{errors.map(({ id, lastAt, place, what }) => (
				<li className="min-w-0" key={id}>
					<p className="font-medium wrap-anywhere">{place ?? what}</p>
					<p className="text-muted-foreground wrap-anywhere">
						<What place={place} what={what} />
						<Timestamp time={lastAt} />
					</p>
				</li>
			))}
		</ul>
	);
}

function What({ place, what }: Pick<ErrorsRow, "place" | "what">) {
	if (place === null) {
		return null;
	}
	return <>{what}, </>;
}
