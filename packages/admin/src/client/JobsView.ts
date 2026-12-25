import { useSearch } from "@tanstack/react-router";
import { Option } from "effect";
import { type ComponentProps, createElement } from "react";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { JobsHealthFigures } from "#client/JobsHealthFigures.tsx";
import { JobsQueues } from "#client/JobsQueues.tsx";
import type { RegisteredQueue } from "#jobs/entry.ts";
import { JobsPage } from "#jobs/Page.ts";

export function JobsView() {
	const api = useClient(JobsPage.contract);
	const health = useQuery(api.health.query(undefined));
	const queues = useQuery(api.queues.query(undefined));
	return createElement(
		"div",
		{ className: "min-w-0 space-y-8" },
		createElement(JobsHealthFigures, { state: health }),
		createElement(QueryView<readonly RegisteredQueue[], unknown>, {
			content: (registered) => createElement(OpenQueue, { health, queues: registered }),
			query: queues,
		}),
	);
}

type OpenQueueProps = Omit<ComponentProps<typeof JobsQueues>, "asked">;

function OpenQueue({ health, queues }: OpenQueueProps) {
	const { queue: asked }: { readonly queue?: unknown } = useSearch({ strict: false });
	if (Option.isNone(health.data) && Option.isNone(health.cause)) {
		return null;
	}
	return createElement(JobsQueues, { asked, health, queues });
}
