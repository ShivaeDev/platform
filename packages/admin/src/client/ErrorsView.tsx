import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { ActionOutcome } from "#client/ActionOutcome.tsx";
import { EmptyState } from "#client/EmptyState.tsx";
import { ErrorCard } from "#client/ErrorCard.tsx";
import { ErrorsPage } from "#errors/Page.ts";
import type { ErrorsRow } from "#errors/Row.ts";

export function ErrorsView() {
	const errors = useQuery(useClient(ErrorsPage.contract).list.query());
	return <QueryView content={(rows) => <ErrorList errors={rows} />} query={errors} />;
}

function ErrorList({ errors }: { readonly errors: readonly ErrorsRow[] }) {
	const repaired = useAction(useClient(ErrorsPage.contract).repaired, { silent: true });
	return (
		<section aria-label="App errors" className="min-w-0 space-y-4">
			<ActionOutcome
				action={repaired}
				done={() => "Removed. If it fails again, it is a new error."}
				failed="Could not remove this error. Try again."
			/>
			<NoErrors shown={errors.length === 0} />
			<ul aria-label="Errors" className="grid min-w-0 gap-4">
				{errors.map((error) => (
					<ErrorCard error={error} key={error.id} onRepaired={() => repaired.dispatch({ id: error.id })} pending={repaired.pending} />
				))}
			</ul>
		</section>
	);
}

function NoErrors({ shown }: { readonly shown: boolean }) {
	if (!shown) {
		return null;
	}
	return <EmptyState title="No errors.">When something in the app fails, it shows up here.</EmptyState>;
}
