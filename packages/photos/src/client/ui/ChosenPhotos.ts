import { Effect, Equal, Schema } from "effect";
import { Command, UiAtom, UiSchema } from "effect/ui";
import { Html, HtmlCommand, HtmlFiles } from "effect/ui/html";
import { chosenPhotos } from "#client/ui/chosenPhoto.ts";
import { resumePhoto } from "#client/ui/resumePhoto.ts";
import { IMAGES } from "#client/ui/takenPhoto.ts";
import { choosePhoto, dropPhoto, retryPhoto } from "#client/ui/travels.ts";

const Ids = Schema.Array(Schema.String);
const Files = Schema.Array(Schema.instanceOf(File));
const Events = UiSchema.TaggedEnum({ Chosen: { ids: Ids }, Removed: { id: Schema.String } });
const Message = UiSchema.TaggedEnum({
	Asked: {},
	Changed: {},
	Chose: { ids: Ids },
	Picked: { files: Files },
	Removed: { id: Schema.String },
	Retried: { id: Schema.String },
});

const args = { ids: Ids, place: Schema.String };
const Choose = Command.make("photos/Choose", { args: { files: Files, place: Schema.String } }, ({ files, place }) =>
	Effect.map(
		Effect.forEach(files, (file) => choosePhoto(file, place)),
		(chosen) => Message.Chose({ ids: chosen.map(({ id }) => id) }),
	),
);
const Drop = Command.make("photos/Drop", { args }, ({ ids, place }) => Effect.forEach(ids, (id) => dropPhoto({ id, place }), { discard: true }));
const Resume = Command.make("photos/Resume", { args }, ({ ids, place }) =>
	Effect.forEach(ids, (id) => resumePhoto({ id, place }), { discard: true }),
);
const Retry = Command.make("photos/Retry", { args: { id: Schema.String } }, ({ id }) => retryPhoto(id));

const addsButton = Html.ref("adds", "button");
const States = UiAtom.family(chosenPhotos, { name: "ChosenPhotos" });

export const ChosenPhotos = Html.component({
	events: Events,
	message: Message,
	model: Schema.Null,
	name: "ChosenPhotos",
	props: Schema.Struct({ ids: Ids, many: Schema.Boolean, place: Schema.String }),
	reads: { chosen: { provider: States, select: (_: unknown, { ids }: { readonly ids: readonly string[] }) => ids } },
}).make({
	init: ($) => $.set(null).run(Command.asNoop(Resume.make({ ids: $.props.ids, place: $.props.place }))),
	// A draft that comes back from the device names photos that wait there.
	onPropsChange: ({ ids }, before) => (Equal.equals(ids, before.ids) ? undefined : Message.Changed()),
	parts: (p) => ({
		adds: p.part("button", (button) => button.ref(addsButton).on("click", Message.Asked())),
		photos: p.reads.chosen,
		removes: p.part("button", (button, id: string) => button.on("click", Message.Removed({ id }))),
		retries: p.part("button", (button, id: string) => button.on("click", Message.Retried({ id }))),
	}),
	update: {
		Asked: ($) => $.run(HtmlFiles.pick(({ files }) => Message.Picked({ files }), { accept: IMAGES, multiple: $.props.many })),
		Changed: ($) => $.run(Command.asNoop(Resume.make({ ids: $.props.ids, place: $.props.place }))),
		Chose: ($, { ids }) => $.emit(Events.Chosen({ ids })),
		Picked: ($, { files }) => {
			const { ids, many, place } = $.props;
			return files.length === 0
				? $.model
				: $.run(Choose.make({ files: files.slice(0, many ? undefined : 1), place }), ...(many ? [] : [Command.asNoop(Drop.make({ ids, place }))]));
		},
		Removed: ($, { id }) => $.emit(Events.Removed({ id })).run(Command.asNoop(Drop.make({ ids: [id], place: $.props.place }))),
		// Its own button goes, and the next one removes the photo: who presses twice would lose it.
		Retried: ($, { id }) => $.run(HtmlCommand.Focus.make({ ref: addsButton }).pipe(Command.asNoop), Command.asNoop(Retry.make({ id }))),
	},
});
