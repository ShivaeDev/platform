import { Effect, Schema } from "effect";
import type { InvitationPage } from "#client/marketingPages.ts";
import { PrerenderFailure } from "#client/PrerenderFailure.ts";
import { type PrerenderedPage, pageHead } from "#client/pageHead.ts";
import type { SharedWords } from "#client/SharedWords.ts";

const InvitationHead = Schema.UndefinedOr(Schema.Struct({ meta: Schema.optional(Schema.Array(Schema.Any)) }));

// Anybody who gets the link sees its preview, so the head is asked for without the code in the address.
export const prerenderInvitation = Effect.fn("React.prerenderInvitation")(function* (
	{ head, path }: InvitationPage,
	picture: SharedWords["picture"],
) {
	const named = yield* Effect.try(() => head?.()).pipe(
		Effect.flatMap(Schema.decodeUnknownEffect(InvitationHead)),
		Effect.mapError(
			() =>
				new PrerenderFailure({
					message: `the head of the invitation ${path} reads the address or data; everybody with the link sees its preview, so return fixed words`,
				}),
		),
	);
	const page: PrerenderedPage = { ...pageHead(named?.meta ?? [], picture), path };
	return page;
});
