import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Photo } from "#client/ui/Photo.ts";
import { photoPicker } from "#client/ui/photoPicker.ts";
import { takesPhoto } from "#client/ui/takesPhoto.ts";
import { Diary } from "#generated/test-support/Diary.ts";

const { write } = connect({ diary: Diary }).api.diary;
const today = { published: false, shownTo: null, title: "Today" };

export const photosForTitle = form(write, (entry, { save }) => [
	// @ts-expect-error a title holds words
	entry.title.draw("Title", photoPicker),
	save("Save"),
]);

export const typedId = form(write, (entry, { save }) => [
	entry.title("Title"),
	// @ts-expect-error nobody types the id of a photo
	entry.photoIds("Photos"),
	save("Save"),
]);

export const noButton = form(write, (entry, { save }) => [
	entry.title("Title"),
	// @ts-expect-error the look leaves out the button that adds a photo
	entry.photoIds.draw("Photos", (field) => photoPicker(field, (h, { photos }) => h.div(photos))),
	save("Save"),
]);

const NoTitle = form(write, (entry, { save }) => [
	entry.photoIds.draw("Photos", (field) => photoPicker(field, (h, { adds, photos }) => h.div(photos, adds(Button(h, "Add")), save("Save")))),
]);

export const unseen = form(write, (entry, { save }) => [
	entry.title("Title"),
	// @ts-expect-error the look leaves out the photos, so nobody sees what is sent
	entry.photoIds.draw("Photos", (field) => photoPicker(field, (h, { adds }) => h.div(adds(Button(h, "Add"))))),
	save("Save"),
]);
// @ts-expect-error the look has no field for the title, so the page has to give it
export const noTitle = page("/", { title: "", view: (h) => h.main(NoTitle(h, { props: { published: true, shownTo: null } })), who: "signedIn" });

// @ts-expect-error a photo needs its shape, too
export const bareId = page("/", { title: "", view: (h) => h.main(Photo(h, "Dune", "f3b0c4c2-0000-4000-8000-000000000000")), who: "signedIn" });

export const beforeThePhoto = page("/", {
	title: "",
	// @ts-expect-error the command is made before there is a photo
	view: (h) => h.main(Button(h, "Add", { runs: takesPhoto(send(write, { ...today, photoIds: [] })) })),
	who: "signedIn",
});

export const forVisitors = page("/", {
	title: "",
	view: (h) => h.main(Button(h, "Add", { runs: takesPhoto((id) => send(write, { ...today, photoIds: [id] })) })),
	// @ts-expect-error visitors cannot add a photo
	who: "anybody",
});
