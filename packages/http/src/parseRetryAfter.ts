import { DateTime, Duration, Option, Result } from "effect";
import { Headers } from "effect/http";

// Effect's parser keeps the header's relative form; typed failures need the instant it names, because they are
// serialized and read later. Delay-seconds count from `now`, an HTTP date stays as written even when already past,
// and a delay beyond DateTime's range has no instant.
export function parseRetryAfter(header: string | undefined, now: DateTime.Utc): DateTime.Utc | undefined {
	const parsed = header === undefined ? undefined : Result.getOrUndefined(Headers.parseRetryAfter(header));
	if (parsed?._tag === "DateTime") {
		return parsed.dateTime;
	}
	return parsed && Option.getOrUndefined(DateTime.make(DateTime.toEpochMillis(now) + Duration.toMillis(parsed.duration)));
}
