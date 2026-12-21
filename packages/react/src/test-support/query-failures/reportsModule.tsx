import { createRoute } from "@tanstack/react-router";
import { queryRoute } from "#client/adapters/queryRoute.ts";
import { clientModule } from "#client/module.ts";
import { type ReportBackend, Reports, reportFailures, summaryAtom } from "#test/query-failures/backend.ts";
import { ReportEditor, ReportScreen, ReportView, SummaryView, WordedReportView } from "#test/query-failures/screens.tsx";

export function reportsModule(backend: ReportBackend) {
	return clientModule({ reports: Reports }, ({ reports }) => ({
		routes: (root) => {
			const report = queryRoute(() => reports.report.query(), { failures: reportFailures });
			const quietReport = queryRoute(() => reports.report.query(), { failures: { ...reportFailures, ReportLocked: "silent" } });
			const summaryQuery = summaryAtom(backend);
			const summary = queryRoute(() => summaryQuery);
			return [
				createRoute({ component: () => <ReportScreen report={summary.useQuery()} />, getParentRoute: () => root, ...summary, path: "/summary" }),
				createRoute({
					component: () => <ReportScreen report={report.useQuery()} />,
					getParentRoute: () => root,
					...report,
					path: "/report",
				}),
				createRoute({
					component: () => <ReportScreen report={quietReport.useQuery()} />,
					getParentRoute: () => root,
					...quietReport,
					path: "/report/quiet",
				}),
				createRoute({ component: () => <SummaryView summary={summaryQuery} />, getParentRoute: () => root, path: "/summary/view" }),
				createRoute({ component: () => <ReportView reports={reports} />, getParentRoute: () => root, path: "/report/view" }),
				createRoute({ component: () => <WordedReportView reports={reports} />, getParentRoute: () => root, path: "/report/worded" }),
				createRoute({
					component: () => <ReportEditor report={report.useLoaded()} reports={reports} />,
					getParentRoute: () => root,
					...report,
					path: "/report/edit",
					staticData: { title: "Edit report" },
				}),
			];
		},
	}));
}
