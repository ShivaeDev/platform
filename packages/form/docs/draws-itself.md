# Forms that draw themselves

For every form: start here, and write by hand only what this can't say. A form draws every field of its command, so a field that the command gets later stands in it too.

```ts
import { form } from "@shivaedev/form/ui/form.ts";

export const EditSession = form(api.sessions.save); // every field, and "Save"
EditSession(h); // a new one
EditSession(h, session); // edits this one: the answer of a query, as it is

export const BookSession = form(api.sessions.save, (session, { rest, save }) => [
	session.clientId("Who is it for?"), // above the rest
	rest({
		durationMinutes: session.durationMinutes("How long?", { follows: session.day.value === "friday" ? 30 : 60 }),
		referredBy: session.clientId.value !== undefined && session.referredBy("Who sent them?"),
	}),
	save("Book"),
]);
BookSession(h, { referredBy: null }); // what is not always on the screen comes from the page
```

## Order and presence

- `rest()` draws all that the view has not placed, in schema order, which `quality` sorts by the alphabet. The order of the keys in `rest({ … })` changes nothing. To move a field up, write it above `rest()`.
- A key of `rest({ … })` takes a label, the field, or `false` for "not shown", which sets nothing: the page hands the value over. A field under a condition belongs there.
- End with one `save("Words")`, or `autosave("Words")` in its place. Write `rest` and each field once.
- `rest()` skips `id`, `version`, `deleted`, secrets, moments, photos, spans of days, lists or cases that hold one of these, and ids that nobody said how to pick. Write them by hand or hand them over after `h`; the compiler names them.
- Rows, groups and cases draw themselves too, and have a `rest` of their own. A list takes the word for one row after its label: `invoice.lines("Lines", "line", (line, { rest }) => [line.productId("Product"), rest()])`. Cases take a word each: `block.span("Length", { days: ["Whole days", (at) => …], hours: "Hours" })`.
- What the page knows and the command doesn't is the third argument of the view: `(plate, { save }, { meals }: { readonly meals: … }) => …`, handed over after `h` like a field.

## What is sent

- **A hidden field of a record is sent as the record holds it.** What was typed in a new form and then hidden is not sent. To empty a record's field, let the choice that hides it do so: `client.kind("Kind", {}, { sets: (kind) => (kind === "person" ? { email: null } : {}) })`.
- Where an answer decides which fields exist, such as whole days or hours, use a union in the schema. Only the chosen case is sent.
- A page that hands over an `id` edits, so it hands over every field. The answer of a query fits. Write `coachId: undefined` for what the record lacks.

## Words

Words in the view win, then `annotateKey({ title, description })` at the key (label and hint, also read by assistants), then the name: `restSeconds` is "Rest seconds". `annotate` names a type, a row, a case or a literal, never a field. For a choice, the words stand after the label: `client.kind("Kind", { person: "A person" })`. Other options: `hint`, `placeholder`, `label: "hidden"`. `row(a, b)` puts fields side by side. An empty choice is "None"; `{ null: "No vet" }` after the label gives it another word.

## Choices from a query

```ts
import { from } from "@shivaedev/form/ui/from.ts";

each.exerciseId(
	"Exercise",
	from(muscle && api.exercises.of.query({ muscle }), (all) => all.map(({ id, name }) => [id, name])),
);
```

- No query yet: the field is not shown. If the schema demands it, a save is refused and says so; else it is sent empty.
- Loading or failed: the field says so, offers another try, and refuses a save, unless the record's own value stands there.
- Another query: a pick stays only if the new choices hold it. Else the form asks to pick again.
- "None" comes by itself for a nullable field.
- To show what is known of the picked one, put a `part` with a query below it: `each.exerciseId.value && LastTime(h, { id: each.exerciseId.value })`.
- `follows` needs the value at once, so a page that fills a field from a query asks it before it draws the form.

## Say once how a client is picked

```ts
// client/form.ts, beside client/api.ts. Import all four from here.
import { forms } from "@shivaedev/form/ui/forms.ts";
import { from } from "@shivaedev/form/ui/from.ts";
import { picks } from "@shivaedev/form/ui/picks.ts";

export const { casesOf, form, formFor, viewOf } = forms(
	picks(ClientId, () => from(api.clients.list.query(), (clients) => clients.map(({ id, name }) => [id, name]))),
);
```

Every field whose schema has the brand `ClientId` is now picked that way, also in a list. A hint, `sets` or a word for nobody is added in the view and leaves the choices as they are: `invoice.customerId("Bill to", { hint: "Who pays" })`. `formFor` doesn't know these picks, because they hold what belongs to whoever is signed in: hand the pairs over there.

## A value that follows others

`follows` fills the field until somebody types there, also if they empty it. A record's value stays: to change it along with another field, let that field say so, such as `line.productId("Product", { sets: (id) => ({ price: priceOf(id) }) })`. Fields that follow each other in a circle stop the form with an error.
