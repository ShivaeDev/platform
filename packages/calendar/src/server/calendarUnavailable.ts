import type { ApiClientFailure } from "@shivaedev/http/apiClient.ts";
import { CalendarUnavailable } from "#failures.ts";

export function calendarUnavailable({ reason, status }: ApiClientFailure<unknown>, explanation: string | undefined) {
	const answer = status === undefined ? reason : `${status}`;
	return new CalendarUnavailable({ reason: explanation === undefined ? answer : `${answer} ${explanation}` });
}
