# Lists from Excel, and back to it

For an app whose people keep a list in Excel: the members of a club, a stock count, the bookings of a bank. They bring the list in with one form, and take a table out with one button.

## Bring rows in

The command takes a list of structs, and its form reads that list from a file:

```ts
export const ImportMembers = form(api.club.addMembers, (club, { save }) => [
	club.members.fromFile("Your list", (member) => [
		member.name("Name"),
		member.since("Member since"),
		member.feeCents("Fee", euros),
		member.role("Role", { coach: "Coach", member: "Member" }),
	]),
	save("Add members"),
]);

ImportMembers(h, { says: ({ added }) => `Added ${added} members` });
```

Name the columns as you would name the fields of a form. A person chooses an Excel file (.xlsx) or a CSV, and the form finds the headings in it. It asks for the columns that it can't find, and for what nobody can know, such as whether 03/04/2026 is in March or in April. Each line goes through your schema. What is wrong is told once with the numbers of its lines, and the person repairs the file or leaves those lines out. Before they save, they see how one line will come in.

When the person had to pick columns and then saved, their device keeps which column is which. The next file with the same headings, such as next month's from their bank, needs no picks, and the form says that it used the earlier ones. Only the places of the columns are kept, and nothing of the file. The places go when the person signs out, and after 400 days without such a file.

Beside “Choose a file” stands “Download a template”: an Excel file with these headings, a line above them that says what goes into each column, and lists to pick from. A person pastes their own list below the headings, and the last column tells them in Excel which lines need a repair. Excel can't run your schema, so it sees what is empty, no day, no number or not in a list, and the form checks the rest. Its words are those of your schema, so a check with a `message` such as `"Enter an email address"` explains the column as well.

The command gets all rows at once. Limit them with `Schema.isMaxLength`, and a longer file is told to be split.

| The column holds          | Write                                                            |
| ------------------------- | ---------------------------------------------------------------- |
| One of a few words        | `member.role("Role", { coach: "Coach", member: "Member" })`      |
| Several words in one cell | `child.allergies("Allergies", { milk: "Milk", nuts: "Nuts" })`   |
| The name of a record      | `member.teamId("Team", teams.map(({ id, name }) => [id, name]))` |
| A date and time           | `shift.startsAt("Start", { zone })`                              |
| Cents                     | `member.feeCents("Fee", euros)`                                  |

**Without `euros`, 20 in the file is saved as 20 cents.** It is your app's function that writes an amount, with its currency beside it, and your tables use the same one:

```ts
export const euros = Object.assign((cents: number) => `€${(cents / 100).toFixed(2)}`, { currency: "EUR" });
```

In a form that edits a record, where a file is not always brought, make the list `Schema.optional(Schema.Array(Member))`.

## Give the rows a schema of their own

The rows are what the file has, and not your record. The command makes records of them:

- **First and last name, where your app has one name:** the rows have `first` and `last`, and the command joins them.
- **Money in and money out in two columns:** the rows have `in` and `out`, both `Schema.NullOr`, with a check that one of them holds an amount. With a single column a person would pick one of the two and leave the other lines out.
- **An amount with S or H beside it:** the rows have `side`, written `booking.side("Side", { in: "H", out: "S" })`, and the command sets the sign.
- **A currency or a status beside it:** the rows have it too, with the words that you know, or a pending payment in dollars comes in as a paid one in euros.

**A column that the file lacks must not empty what you know.** Where the command changes records that exist, make the field `Schema.optionalKey(…)`. It is then absent from every row, while an empty cell arrives as an empty text or `null`. With `Schema.NullOr(…)` alone both are `null`.

## When the same file comes twice

**A file that somebody brings in twice sends the same rows twice.** So does a second press when the answer to the first got lost. Only your command knows what is there already: give the table a unique column, insert with `insertManyOrIgnore`, and answer how many were new. Two equal coffees on one day are two bookings. Where the file has no number of its own for a line, count the equal lines within the file and make that count a part of the unique column.

## Say which line is wrong

A check of the whole list names the row by its place, and the form tells the person the line in the file:

```ts
const nobodyTwice = Schema.makeFilter((guests: readonly Guest[]) => {
	const emails = guests.map(({ email }) => email.toLowerCase());
	return emails.flatMap((email, place) =>
		email !== "" && emails.indexOf(email) < place ? [{ issue: "This guest is on the list already", path: [place, "email"] }] : [],
	);
});
```

**With only a text in place of `issue` and `path`, nobody learns which line is meant,** and it can't be left out. The same holds for a `Conflict` of your server: `field: "members.3.email"` names the fourth row.

## Hand rows out

```ts
Table(h, members, { downloads: true, label: "Members", search: true }, (member) => [
	member.name("Name"),
	member.feeCents("Fee", euros),
	member.role("Role", { coach: "Coach", member: "Member" }),
]);
```

`downloads` puts a button above the table that saves its rows for Excel, as they are searched and sorted. Days and amounts stay days and amounts there, and somebody's name that is a formula is only a text. In the installed app the phone's share sheet opens with the file. **The table only knows the rows you give it,** so where your server sends one page at a time, that page is all the file holds.

With the same headings in the table and in the form, a person can take a list out, change it in Excel and bring it in again. Give both a column that tells the rows apart, such as the member's number.
