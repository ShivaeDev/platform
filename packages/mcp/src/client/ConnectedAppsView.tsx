import { hostOrigin } from "@shivaedev/react/client/hostOrigin.ts";
import { ConnectedAppsList } from "#client/ConnectedAppsList.tsx";
import { CopiedAddress } from "#client/CopiedAddress.tsx";
import { PageColumn } from "#client/PageColumn.tsx";
import { PageHeading } from "#client/PageHeading.tsx";

export function ConnectedAppsView({ app }: { readonly app: string }) {
	return (
		<PageColumn width="42rem">
			<PageHeading>Connected apps</PageHeading>
			<p style={{ margin: 0 }}>
				An assistant such as Claude can use {app} as you. Add a connector with this address to it, and it asks you to sign in.
			</p>
			<CopiedAddress address={`${hostOrigin()}/mcp`} />
			<section>
				<h2 style={{ fontSize: "1rem", fontWeight: 600, margin: "0.75rem 0 0" }}>Connected now</h2>
				<ConnectedAppsList />
			</section>
		</PageColumn>
	);
}
