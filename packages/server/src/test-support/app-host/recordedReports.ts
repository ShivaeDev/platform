import { Cause, ErrorReporter } from "effect";

function reported(reason: Cause.Reason<unknown>) {
	return Cause.isInterruptReason(reason) || !ErrorReporter.isIgnored(Cause.isFailReason(reason) ? reason.error : reason.defect);
}

// Records what a reporter built with ErrorReporter.make would report, so an answer marked as ignored is not counted as a second report.
export function recordedReports(reports: Cause.Cause<unknown>[]) {
	return ErrorReporter.layer([
		{
			[ErrorReporter.TypeId]: ErrorReporter.TypeId,
			report: ({ cause }) => {
				const kept = cause.reasons.filter(reported);
				if (kept.some((reason) => !Cause.isInterruptReason(reason))) {
					reports.push(Cause.fromReasons(kept));
				}
			},
		},
	]);
}
