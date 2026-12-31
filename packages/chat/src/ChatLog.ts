import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { VirtualList } from "effect/ui/kit";

const Message = UiSchema.TaggedEnum({ Followed: {}, Moved: { atEnd: Schema.Boolean } });

// What nobody has seen yet counts as the shortest message. A guess that is too tall makes the conversation shrink under the finger of somebody
// who has just begun to read back, and the browser then puts them at its end again.
const SHORTEST = 40;

export const ChatLog = Html.component({
	message: Message,
	model: Schema.Struct({ asked: Schema.Int, away: Schema.Boolean }),
	name: "ChatLog",
	props: Schema.Struct({ keys: Schema.Array(Schema.String), mine: Schema.optional(Schema.String) }),
	restore: false,
}).make({
	init: () => ({ asked: 0, away: false }),
	parts: (p, { asked, away }) =>
		p.child(VirtualList, {
			onEmit: { Scrolled: ({ atEnd }) => Message.Moved({ atEnd }) },
			parts: (list) => ({ ...list, away, latest: p.part("button", (b) => b.on("click", Message.Followed())) }),
			props: {
				contentAlignment: "start",
				followEnd: { threshold: 24 },
				itemSize: SHORTEST,
				keys: p.props.keys,
				// Everything that a page of messages has, because find in page and a screen reader know only what is there.
				overscan: 100,
				scrollTo: { id: `${asked} ${p.props.mine}`, target: { _tag: "End" } },
				sizes: p.props.keys.map(() => SHORTEST),
			},
		}),
	update: {
		Followed: ($) => $.evolve({ asked: $.model.asked + 1 }),
		Moved: ($, { atEnd }) => $.evolve({ away: !atEnd }),
	},
});
