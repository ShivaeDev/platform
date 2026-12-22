import { httpStatus } from "#rules/stories/httpStatus.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/http/orders.ts": `import * as HttpStatus from "effect/http/HttpStatus";

export function failure(response: Response) {
	switch (response.status) {
		case 200:
			return undefined;
		case 409: // reported: Handle the typed domain error here
			return new OrderChanged();
		case HttpStatus.fromLiteral("Gone"): // reported
			return new OrderMissing();
	}
	switch (response.statusText) {
		case 409:
			return new OrderChanged();
	}
}
`,
	"src/orders.ts": `import * as HttpStatus from "effect/http/HttpStatus";

export const missing = (error: HttpError) => error.status === 404; // reported
export const denied = (error: HttpError) => error.status === HttpStatus.fromLiteral("Forbidden"); // reported
export const signedOut = (error: HttpError) => [401, 403].includes(error.status); // reported
export const settled = (response: Response) => [204, 404].includes(response.status); // reported
export const failed = (error: HttpError) => error.status !== 400; // reported
export const broken = (error: HttpError) => error.status >= 500 && error.status < 600; // reported
export const accepted = (response: Response) => response.status < 400; // reported
export const refused = (error: HttpError) => error.status > 499; // reported
export const answered = (error: HttpError) => error.status <= 499; // reported

export const unknown = (error: OrderError) => error._tag === "OrderMissing";
export const rare = (order: Order) => [404, 500].includes(order.total);
export const large = (order: Order) => order.total === 404;
export const empty = (response: Response) => response.status === 204;
export const unchanged = (response: Response) => response.status === HttpStatus.fromLiteral("NotModified");
export const finished = (response: Response) => [200, 204].includes(response.status);
export const later = (response: Response) => response.status + 500;
export const stopped = (run: Run) => run.status !== 0;
`,
};

ruleStory.it(
	"domain code handles typed errors and leaves HTTP error statuses to the adapter that translates them",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(httpStatus);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
