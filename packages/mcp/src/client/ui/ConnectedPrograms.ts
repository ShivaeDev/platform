import { DateTime } from "effect";
import { hostOrigin } from "@shivaedev/client/hostOrigin.ts";
import { contractView } from "@shivaedev/client/ui/contractView.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { ConnectedClients } from "@shivaedev/identity/generated/ConnectedClients.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { List } from "@shivaedev/kit/List.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { copied } from "#client/ui/copied.ts";
import { SECTION_HEADING } from "#client/ui/pageColumn.ts";
import { programRow } from "#client/ui/programRow.ts";

const Programs = queryView({
	name: "ConnectedPrograms",
	queries: ({ api }: { readonly api: ContractClient<typeof ConnectedClients> }) => ({ programs: api.list.query() }),
	view: (h, { api, programs }) =>
		programs.length === 0
			? h.p.class("kit-hint").children("Nothing is connected yet.")
			: List(h).children(
					programs.map(({ clientId, connectedAt, name }) => {
						const known = name ?? "A program without a name";
						const detail = `Connected ${DateTime.formatLocal(connectedAt, { dateStyle: "medium" })}`;
						return programRow(
							h,
							{ detail, id: clientId, name: known },
							Button(h, "Disconnect", { runs: send(api.disconnect, { clientId }), variant: "outline" }).attr("aria-label", `Disconnect ${known}`),
						);
					}),
				),
});

// The address that a person gives their assistant, with a button that copies it, and the programs that use the app as them, each with a button
// that ends it.
export const ConnectedPrograms = contractView("ConnectedProgramsPart", ConnectedClients, (h, api) =>
	Stack(h).children(
		copied(h, `${hostOrigin()}/mcp`, "the address"),
		h.section(h.h2.style(SECTION_HEADING).children("Connected now"), Programs(h, { props: { api } })),
	),
);
