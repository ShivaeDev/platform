# Tables by key

For a field that holds something for each of some keys: an amount for each item, the opening hours of each day, a welcome in each language. The schema says it with `Schema.Record`, and the command takes and sends it as such an object.

## Let people add the keys

`costs: Schema.Record(ItemId, Amount)` is a list whose rows have a `key` and a `value`:

```ts
building.costs("Costs", "Cost", (cost) => [cost.key("Item", items), cost.value("Amount")]);
```

People add and remove rows as in [every list](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/lists.md). A key that another row has can't be picked, and "Add cost" goes once every key is there. A table has no order, so nobody moves its rows. A key without choices, such as the number of a round, is typed: `score.key("Round")`. Rows are numbered, so call one "Score" and not "Round", or "Round 2" holds round 7.

Where the value is a struct, its fields are `cost.value.amount("Amount")`. Inside a row `cost.value` is the field, so the amount that it holds is `cost.value.value`, and the picked item is `cost.key.value`.

## Draw a field for every key

Where the keys are known, `.each` draws a field for each, and nobody adds or removes one. First come the keys with their words: a schema that lists its keys asks for a word for each, and for other keys the page gives pairs. Then comes what the value takes everywhere after its label, because the word of the key is its label:

```ts
// hours: Schema.Record(Weekday, Schema.optionalKey(Hours))
shop.hours.each("Opening hours", { fri: "Friday", sat: "Saturday" }, (day) => row(day.opens("Opens at"), day.closes("Closes at")));
// welcome: Schema.Record(LanguageId, Schema.String)
shop.welcome.each("Welcome", languages);
// may: Schema.Record(RoleId, Schema.Literals(["nothing", "read"]))
team.may.each("Who may do what", roles, { nothing: "Nothing", read: "Read" });
// visits: Schema.Record(Weekday, Schema.Array(Visit))
room.visits.each("Visits", { fri: "Friday", sat: "Saturday" }, "Visit", (visit) => visit.at("At"));
```

One number stands beside its key, and so do up to two numbers or times in a `row(…)`. Where the page is too narrow, they stand below it.

**What may be left out depends on who lists the keys:**

- **The schema:** every key has to be there, unless `Schema.optionalKey` stands around the value. A struct then gets a box to tick, so a closed day is an answer. An emptied text is sent as `""`.
- **The page:** every key may be left out. A text that somebody empties leaves the table, and so does a list with nothing ticked that the schema doesn't take empty. A key that the table holds and the page does not name is not shown, and stays.

## Read and fill a table

`building.costs.value` is the table as the command takes it, without what somebody is still writing.

With `.each`, `set` fills the keys that you name and leaves the others with what somebody is writing there, and `undefined` empties one: `set({ welcome: { [german]: "Moin" } })`. Where people add the rows, `set` replaces the whole table, as in a list.

When two people change different keys, both changes stay. Only for a key that both changed does the form ask whose to save.

**A save sends the whole table.** So where each person has a key of their own, such as an answer each, a table is the wrong command: hand in everybody's and the browser has the private ones, hand in only theirs and the save deletes the rest. Give the answer of one person a command with one text.
