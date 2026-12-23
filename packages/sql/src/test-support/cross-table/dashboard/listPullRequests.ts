import { DateTime, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { readSql } from "#readSql.ts";
import { DashboardConfig } from "#test/cross-table/dashboard/Config.ts";
import { PullRequestWithOptionalReport, type Since } from "#test/cross-table/dashboard/rows.ts";

export const listPullRequests = Effect.fn("Dashboard.listPullRequests")(function* ({ since }: typeof Since.Type) {
	const sql = yield* SqlClient.SqlClient;
	const tables = yield* DashboardConfig;
	return yield* readSql(PullRequestWithOptionalReport)`
			select p.id as "pullRequestId", p.title, p.updated_at as "updatedAt",
			       r.id as "reportId", r.score
			from ${sql(tables.pullRequests)} p
			left join ${sql(tables.reports)} r on r.pull_request_id = p.id
			where p.updated_at >= ${DateTime.toDateUtc(since)}
			order by p.id`;
});
