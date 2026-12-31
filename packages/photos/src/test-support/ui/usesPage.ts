import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { CameraIcon } from "@shivaedev/icon/CameraIcon.ts";
import { ImagePlusIcon } from "@shivaedev/icon/ImagePlusIcon.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { Photo } from "#client/ui/Photo.ts";
import { photoPicker } from "#client/ui/photoPicker.ts";
import { takesPhoto } from "#client/ui/takesPhoto.ts";
import { PhotoId } from "#PhotoId.ts";
import { PhotoRef } from "#PhotoRef.ts";
import { standIn } from "#test/ui/standIn.ts";

const Poses = Schema.Struct({ back: Schema.optionalKey(PhotoId), front: Schema.optionalKey(PhotoId), side: Schema.optionalKey(PhotoId) });

const api = {
	addPoses: standIn("bodyPhotos.add", {
		photos: Poses.check(Schema.makeFilter((poses) => Object.keys(poses).length > 0 || "Add at least one photo")),
	}),
	allowAssistant: standIn("assistant.allow", {}),
	changeItem: standIn("items.change", { id: Schema.String, photoId: Schema.optionalKey(Schema.NullOr(PhotoId)), title: Schema.NonEmptyString }),
	readLabel: standIn("labels.read", { front: PhotoId, nutrition: PhotoId }),
	sendMessage: standIn("messages.send", { body: Schema.String, photoId: Schema.optionalKey(PhotoId) }),
	setEveningPhoto: standIn("verdicts.setEveningPhoto", { itemId: Schema.String, photoId: Schema.NullOr(PhotoId) }),
};

const ItemForm = form(api.changeItem, (item, { save }) => [item.title("Title"), item.photoId.draw("Photo", photoPicker), save("Save item")]);

const Composer = form(api.sendMessage, (message, { save }) => {
	const beside = [message.body("Message", { label: "hidden" }), save("Send")];
	return [
		message.photoId.draw(
			"Photo of the message",
			(field) =>
				photoPicker(field, (h, { adds, count, photos }) =>
					Stack(h).children(photos, Row(h).children(beside, adds(IconButton(h, "Add photo", { disabled: count > 0, icon: CameraIcon })))),
				),
			{ label: "hidden" },
		),
	];
});

const PosesForm = form(api.addPoses, ({ photos }, { row, save }) => [
	row(photos.front.draw("Front", photoPicker), photos.side.draw("Side", photoPicker), photos.back.draw("Back", photoPicker)),
	save("Save photos"),
]);

function eveningPhoto<M>(h: Html.H<M>, { photo, title }: { readonly photo: PhotoRef | null; readonly title: string }) {
	const setsPhoto = takesPhoto((photoId) => send(api.setEveningPhoto, { itemId: title, photoId }));
	return photo === null
		? Button(h, "Add a photo", { icon: ImagePlusIcon, runs: setsPhoto })
		: Dialog(h, `Your photo of ${title}`, { button: Button(h, "Change photo"), description: "Changes show for both of you." }, (close) => [
				Button(h, "Choose another photo", { onDone: close, runs: setsPhoto }),
				Button(h, "Remove the photo", { onDone: close, runs: send(api.setEveningPhoto, { itemId: title, photoId: null }), variant: "outline" }),
			]);
}

const PackMessage = UiSchema.TaggedEnum({
	Agreed: {},
	Read: {},
	TookFront: { photo: PhotoRef },
	TookTable: { photo: PhotoRef },
	Unread: { words: Schema.String },
});
const Pack = Html.component({
	message: PackMessage,
	model: Schema.Struct({
		agreed: Schema.Boolean,
		front: Schema.NullOr(PhotoRef),
		step: Schema.Literals(["photos", "read"]),
		table: Schema.NullOr(PhotoRef),
		unread: Schema.NullOr(Schema.String),
	}),
	name: "Pack",
}).make({
	init: () => ({ agreed: false, front: null, step: "photos" as const, table: null, unread: null }),
	update: {
		Agreed: ($) => $.evolve({ agreed: true }),
		Read: ($) => $.evolve({ step: () => "read" as const }),
		TookFront: ($, { photo }) => $.evolve({ front: () => photo }),
		TookTable: ($, { photo }) =>
			$.evolve({ table: () => photo, unread: () => null }).run(
				send(api.readLabel, { front: $.model.front?.id ?? "", nutrition: photo.id }).asked({
					onFailure: (words) => PackMessage.Unread({ words }),
					onSuccess: () => PackMessage.Read(),
				}),
			),
		Unread: ($, { words }) => $.evolve({ unread: () => words }),
	},
	view: (h, { agreed, front, step, table, unread }) => {
		if (step === "read") {
			return h.p("It is oats");
		}
		if (!agreed) {
			const asks = { confirm: "Allow", description: "Your photos go to the assistant.", destructive: false, title: "Let the assistant read it?" };
			return Button(h, "Photograph the front", { asks, icon: CameraIcon, onDone: PackMessage.Agreed(), runs: send(api.allowAssistant, {}) });
		}
		if (front === null) {
			return Button(h, "Photograph the front", { icon: CameraIcon, onDone: (photo) => PackMessage.TookFront({ photo }), runs: takesPhoto() });
		}
		const takesTable = { icon: CameraIcon, onDone: (photo: PhotoRef) => PackMessage.TookTable({ photo }), runs: takesPhoto() };
		return h.div(
			Photo(h, "Front of the pack", front),
			table === null ? Button(h, "Photograph the nutrition table", takesTable) : Photo(h, "Nutrition table", table),
			table !== null && unread === null && h.p.attr("role", "status").children("Reading the label…"),
			table !== null
				&& unread !== null && [
					h.p.attr("role", "alert").children(unread),
					Button(h, "Photograph the table again", takesTable),
					Button(h, "Read it again").on("click", PackMessage.TookTable({ photo: table })),
				],
		);
	},
});

const DUNE = { height: 10, id: "f3b0c4c2-0000-4000-8000-000000000000", width: 10 };

export const usesPage = page("/uses", {
	title: "Uses",
	view: (h, { title }) =>
		h.main(
			h.h1(title),
			h.section.attr("aria-label", "Item").children(ItemForm(h, { props: { id: "1", photoId: DUNE.id, title: "Dune" } })),
			Dialog(h, "Edit Solaris", { button: Button(h, "Edit") }, () => [
				ItemForm(h, { key: "sheet", props: { id: "3", photoId: null, title: "Solaris" } }),
			]),
			h.section.attr("aria-label", "Composer").children(Composer(h, {})),
			h.section.attr("aria-label", "Poses").children(PosesForm(h, {})),
			h.div.attrs({ "aria-label": "Alien", role: "group" }).children(eveningPhoto(h, { photo: null, title: "Alien" })),
			h.div.attrs({ "aria-label": "Dune", role: "group" }).children(eveningPhoto(h, { photo: DUNE, title: "Dune" })),
			h.div.attrs({ "aria-label": "Pack", role: "group" }).children(Pack(h, {})),
		),
	who: "signedIn",
});
