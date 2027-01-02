import { Schema } from "effect";
import type { Html } from "effect/ui/html";
import { ClientId, Id } from "#test/apps/studio.ts";
import { api, saves } from "#test/apps/studioApi.ts";
import { form as plain } from "#ui/form.ts";
import { formFor } from "#ui/formFor.ts";
import { forms } from "#ui/forms.ts";
import { from } from "#ui/from.ts";
import { picks } from "#ui/picks.ts";
import { viewOf as plainViewOf } from "#ui/viewOf.ts";

declare const h: Html.H<never>;
const pickClient = picks(ClientId, () => from(api.clients.list.query(), (all) => all.map(({ id, name }) => [id, name])));
const { form, viewOf } = forms(pickClient);

// @ts-expect-error Nobody said here how to pick a client, so the page has to say whose session it is.
plain(api.sessions.save)(h);
form(api.sessions.save)(h);
// @ts-expect-error What stays away has to come from the page.
form(api.clients.save, (_, { rest, save }) => [rest({ name: false }), save()])(h);
form(api.workouts.save, (workout, { save }) => [
	// @ts-expect-error Nobody said how to pick an exercise.
	workout.exercises("Exercises"),
	save(),
]);
form(api.workouts.save, (workout, { rest, save }) => [
	workout.name(),
	// @ts-expect-error This rest is of the form around it.
	workout.exercises("Exercises", "Exercise", (each) => [each.exerciseId("Exercise", []), each.muscle(), rest()]),
	save(),
]);
form(api.clients.save, (client, { rest, save }) => [
	// @ts-expect-error One field alone under a condition is not always there.
	rest({ address: client.address("Address", (at) => client.kind.value === "company" && at.city()) }),
	save(),
]);
form(api.sessions.save, (session, { save }) => [
	session.clientId(
		"Client",
		// @ts-expect-error The query answers exercises, and this field holds a client.
		from(api.exercises.of.query({ muscle: "legs" }), (all) => all.map(({ id, name }) => [id, name])),
	),
	save(),
]);
// @ts-expect-error A number follows a number.
form(api.sessions.save, (session, { save }) => [session.durationMinutes("Duration", { follows: "60" }), save()]);
// @ts-expect-error For a person, rest() would draw the e-mail after all: rest({ email: … && fields.email(…) }).
form(api.clients.save, (client, { rest, save }) => [client.kind(), client.kind.value === "company" && client.email(), rest(), save()]);
form(api.clients.save, (client, { rest, save }) => [
	rest({
		// @ts-expect-error This draws another field: write email: fields.email(…)
		email: client.slug(),
		// @ts-expect-error The command has no such field.
		nmae: "Name",
		// @ts-expect-error This draws no field: write slug: fields.slug(…), or false for none
		slug: { follows: "x" },
	}),
	save(),
]);
form(api.clients.save, (client, { rest, save }) => [
	rest({
		address: client.address("Address", (at) => [
			at.city("City"),
			// @ts-expect-error The group has no such field. The line above, which draws it, is fine.
			at.stret("Street"),
		]),
	}),
	save(),
]);
// @ts-expect-error What may be false has to come from the page.
form(api.clients.save, (client, { rest, save }) => [rest({ slug: client.kind.value === "company" && client.slug() }), save()])(h);
// @ts-expect-error Words alone don't draw whose session it is, where nobody said how to pick a client.
plain(api.sessions.save, (_, { rest, save }) => [rest({ clientId: "Client" }), save()]);
// @ts-expect-error "None" comes by itself where the schema lets nobody be picked, and nowhere else.
picks(ClientId, () => from(api.clients.list.query(), () => [[null, "Nobody"]]));
// @ts-expect-error Say once how to pick ClientId
forms(pickClient, pickClient);

// @ts-expect-error The name would stand there twice: say it in rest({ … }) or outside of it.
form(api.clients.save, (client, { rest, save }) => [client.name("Full name"), rest({ name: "Name" }), save()]);
// @ts-expect-error The words of a choice stand after its label.
form(api.clients.save, (client, { rest, save }) => [rest({ kind: client.kind({ person: "A person" }) }), save()]);

const Edit = form(api.clients.save);
const ada = { address: { city: "", street: "" }, email: null, id: "1", kind: "person", name: "Ada", slug: "ada" } as const;
// @ts-expect-error A record that lacks its notes would show none, and a save would take them away.
Edit(h, ada);
Edit(h, { ...ada, notes: "" });
// @ts-expect-error Also where the view gave them words.
form(api.clients.save, (_, { rest, save }) => [rest({ notes: "Notes" }), save()])(h, ada);
Edit(h, { kind: "person" });
Edit(h);

const Whose = Schema.Struct({ clientId: ClientId, note: Schema.String });
viewOf(Whose, (each) => [each.clientId(), each.note()]);
// @ts-expect-error Nobody said here how to pick a client.
plainViewOf(Whose, (each) => [each.clientId(), each.note()]);
formFor(
	(_person) => api.sessions.save,
	// @ts-expect-error Of a person's own form the page says what it offers, because picks lists what belongs to whoever is signed in.
	(session, { rest, save }) => [session.clientId("Whose is it?"), rest(), save()],
);
formFor(
	(_person) => api.sessions.save,
	(session, { rest, save }, { clients }: { readonly clients: readonly (readonly [typeof ClientId.Type, string])[] }) => [
		rest({ clientId: session.clientId("Whose is it?", clients), referredBy: session.referredBy("Who sent them?", clients) }),
		save(),
	],
)(h, { clients: [], person: "ada" });

const ClientItself = saves({ id: ClientId, name: Schema.String });
// @ts-expect-error The page says which client is edited.
form(ClientItself)(h);
form(ClientItself)(h, { id: ClientId.make("ada"), name: "Ada" });

// A record may lack what the schema lets it lack, and it is the record of a query that knows the field. One that never heard of it is refused.
const Dish = saves({
	cookId: Id,
	id: Id,
	name: Schema.String,
	note: Schema.optionalKey(Schema.String),
	potId: Schema.optionalKey(Schema.String),
});
declare const dish: typeof Dish.payload.Type;
form(Dish)(h, dish);
form(Dish)(h, { name: "Soup" });
// @ts-expect-error A save would empty its note and its pot, and make up another cook.
form(Dish)(h, { id: "1", name: "Soup" });
const ofAda = { ...api.clients.save, subject: "ada" };
// @ts-expect-error A command of one person takes a formFor.
form(ofAda);

// A view that wrote every field by hand is no protection against a page that forgets one.
const Friend = saves({ id: Id, mobile: Schema.NullOr(Schema.String), name: Schema.String });
const EditFriend = form(Friend, (friend, { save }) => [friend.name("Name"), friend.mobile("Mobile"), save()]);
EditFriend(h);
EditFriend(h, { name: "Ada" });
EditFriend(h, { id: "1", mobile: null, name: "Ada" });
// @ts-expect-error Her number would be empty in the form and gone after the save.
EditFriend(h, { id: "1", name: "Ada" });
// @ts-expect-error Nobody can save this form: end the view with save("Save").
form(api.clients.save, (_, { rest }) => [rest()]);
form(api.sessions.save, (session, { rest, save }) => [
	// @ts-expect-error Write from(query, (answer) => pairs).
	session.clientId("Client", api.clients.list.query()),
	rest(),
	save(),
]);
