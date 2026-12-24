import { useLocation } from "@tanstack/react-router";
import { Option } from "effect";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import type { ConsentCalls, ConsentRequest } from "#client/adapters/consentCalls.ts";
import { ConsentMessage } from "#client/ConsentMessage.tsx";
import { ConsentQuestion } from "#client/ConsentQuestion.tsx";
import { PageColumn } from "#client/PageColumn.tsx";

export interface ConsentViewProps {
	readonly app: string;
	readonly calls: ConsentCalls;
	readonly can?: readonly string[] | undefined;
}

export function ConsentView({ app, calls, can }: ConsentViewProps) {
	const query = useLocation({ select: ({ searchStr }) => searchStr.replace(/^\?/u, "") });
	const request = useQuery(calls.request(query));
	return (
		<PageColumn width="28rem">
			<QueryView content={(asked) => <Asked app={app} asked={asked} calls={calls} can={can} query={query} />} query={request} />
		</PageColumn>
	);
}

function Asked({ asked, ...props }: ConsentViewProps & { readonly asked: Option.Option<ConsentRequest> | "guest"; readonly query: string }) {
	if (asked === "guest") {
		return <ConsentMessage title="You are here as a guest">Connecting a program needs an account of your own.</ConsentMessage>;
	}
	if (Option.isNone(asked)) {
		return (
			<ConsentMessage title="No connection is waiting">This request is not complete or has expired. Connect again from your program.</ConsentMessage>
		);
	}
	return <ConsentQuestion {...props} asked={asked.value} />;
}
