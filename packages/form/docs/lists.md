# Lists of records, and choices among many

For a form that asks for more than single fields: the lines of an invoice, the answers of a question, an address that may be missing, one customer of eight hundred. Everything in the [README](https://github.com/ShivaeDev/platform/tree/main/packages/form#readme) holds inside a row too.

## Ask for a list of records

Say what the list is called, what one row is called, and which fields a row has:

```ts
const EditRecipe = form(api.recipes.update, (recipe, { save }) => [
	recipe.title("Title"),
	recipe.ingredients("Ingredients", "Ingredient", (line) => [line.foodId("Food", foods), line.grams("Amount"), line.note("Note")]),
	save("Save"),
]);
```

The second word stands above each row and on its buttons: "Ingredient 2", "Add ingredient", "Remove ingredient 2". A row that is moved is called by the first words in it, such as "Milk is now 1 of 3", so put the field that tells the rows apart first.

A new row starts with the defaults of the schema. `Schema.NonEmptyArray` begins with one empty row, `Schema.isMinLength(2)` with two, and `Schema.isMaxLength(12)` takes the button away at twelve. A row may hold a list of its own.

Where each row is one of several cases, write the cases as for a single field. A case that asks nothing is its word:

```ts
recipe.steps("Steps", "Step", {
	bake: ["Bake", ({ minutes }) => minutes("Minutes")],
	mix: ["Mix", ({ tools }) => tools("Tools", "Tool", (tool) => tool.name("Tool"))],
	rest: "Rest",
});
```

**What a row holds and the form does not ask for goes back to the server as it came.** So a field that this person may not change, such as who paid for the line, belongs in no payload of theirs.

What a person removes can be put back until the save, with all that they wrote in it. When somebody else saves the list meanwhile, it counts as one field: "Keep mine" keeps all rows as they stand here. In a [table by key](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/tables.md), each key counts by itself.

A list is typed or [comes from a file](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/spreadsheets.md). Where an app wants both, the file gets a form of its own, whose command adds its rows.

## Take an answer only once

Say it in the schema, where the server checks it too: `Schema.isUnique()` where the whole item comes once, and `isUniqueBy` of `@shivaedev/contract/isUniqueBy.ts` where a part of it does:

```ts
members: Schema.Array(Member).check(
	isUniqueBy(({ personId }) => personId, { message: "This person is in the band already" }),
	isUniqueBy(({ plays }) => (plays === "voice" ? plays : undefined), { message: "The band has a singer already" }),
);
```

An answer that another row has can't be picked then, and a text that is there twice gets the message in its row. An item for which the function returns nothing may come as often as it likes. Where exactly one is special, such as who leads a team, ask for it beside the list, with the people in the list as its choices.

## Read the rows, and add some

`value` holds every row on the screen. What somebody is still writing is `undefined` there, so say what it counts as:

```ts
h.p(`${invoice.lines.value.reduce((sum, { quantity = 0, cents = 0 }) => sum + quantity * cents, 0)} cents`);
```

`add` puts rows below those that are there. They are new records with an `id` of their own, also when you copy them from others, and a field that you leave out is the person's to write. **`set` replaces the whole list, and nobody can put the old rows back.**

```ts
Button(h, "Add my usual breakfast").on("click", meal.portions.add(usual));
```

## Point to another row

Give the rows an `id` that the schema makes, and give the field these rows as choices. The choice then stays when somebody renames the row, and a copy of a question points to its own answers. A row appears among the choices once it has its name.

```ts
const Id = Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID())));

quiz.questions("Questions", "Question", (question) => [
	question.text("Question"),
	question.answers("Answers", "Answer", (answer) => answer.text("Answer")),
	question.right(
		"Right answer",
		question.answers.value.map(({ id, text }) => [id, text]),
	),
]);
```

## Ask for a group that may be missing

`Schema.NullOr` or `Schema.optional` around a struct draws a box to tick, and its fields once it is ticked. Without the tick, `null` is sent, or nothing:

```ts
order.gift("This is a gift", (gift) => [gift.from("From"), gift.note("Note")]);
```

## Write a part once

A group, a group that may be missing and a row all take a label and a view, so one made with `viewOf` fits each of them. Cases that several fields share are made with `casesOf(Condition, { … })` from `@shivaedev/form/ui/casesOf.ts` in the same way.

```ts
const address = viewOf(Address, (at, { row }) => [at.street("Street"), row(at.zip("Zip"), at.city("City"))]);

customer.address("Address", address); // a struct
customer.postAddress("Post goes elsewhere", address); // one that may be missing
customer.branches("Branches", "Branch", address); // a list
```

One that needs something from the page is a function that returns it: `order.lines("Lines", "Line", lineOf(products))`, where `lineOf = (products: Products) => viewOf(Line, (line) => […])`.

## Choose one of many

Pass pairs, as for every id. Up to six are buttons and up to fifteen a list. Above that, a person types to find one. A third text is found as well, and tells two of the same name apart:

```ts
invoice.customerId(
	"Customer",
	customers.map(({ id, name, town }) => [id, name, town]),
);
```

Where the schema allows `null`, one pair says what that is called: `[[null, "Nobody"], ...people]`. Pairs that you keep in a `const` need `as const`: `teams.map(({ id, name }) => [id, name] as const)`.

What you want to show about the one that is picked, such as a link that opens it, stands below the field and reads its `value`: `invoice.customerId.value && customerLine(h, customers, invoice.customerId.value)`.

A saved choice that is not among the pairs stays as it is, such as an archived exercise. One that was offered and is gone because of what this person changed is told as "Pick again", and is never sent.
