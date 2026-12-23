import { useLocation } from "@tanstack/react-router";
import { Option } from "effect";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import type { ConsentCalls, ConsentRequest } from "#client/adapters/consentCalls.ts";
import { ConsentMessage } from "#client/ConsentMessage.tsx";
import { ConsentQuestion } from "#client/ConsentQuestion.tsx";

export interface ConsentViewProps {
	readonly app: string;
	readonly calls: ConsentCalls;
}

export function ConsentView({ app, calls }: ConsentViewProps) {
	const query = useLocation({ select: ({ searchStr }) => searchStr.replace(/^\?/u, "") });
	const request = useQuery(calls.request(query));
	return (
		<main
			style={{
				boxSizing: "border-box",
				display: "grid",
				gap: "1.25rem",
				gridTemplateColumns: "minmax(0, 1fr)",
				margin: "0 auto",
				maxWidth: "28rem",
				overflowWrap: "anywhere",
				padding: "3rem 1rem",
				width: "100%",
			}}
		>
			<QueryView content={(asked) => <Asked app={app} asked={asked} calls={calls} query={query} />} query={request} />
		</main>
	);
}

function Asked({ asked, ...props }: ConsentViewProps & { readonly asked: Option.Option<ConsentRequest>; readonly query: string }) {
	if (Option.isNone(asked)) {
		return (
			<ConsentMessage title="No connection is waiting">This request is not complete or has expired. Connect again from your program.</ConsentMessage>
		);
	}
	return <ConsentQuestion {...props} asked={asked.value} />;
}
