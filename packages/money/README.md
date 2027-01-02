# @shivaedev/money

Amounts of money in whole cents. Somebody types 1,234.50 and you store 123450, so sums are exact. This package is not on npm yet. A page that shows one month and leads to the others: [Show a month](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md#show-a-month).

## Keep an amount

```ts
import { Schema } from "effect";
import { Cents } from "@shivaedev/money/cents.ts";
import { money } from "@shivaedev/money/money.ts";

export const euros = money("EUR");

// From one cent to a million
const Amount = Cents.check(Schema.isBetween({ maximum: 100_000_000, minimum: 1 }));
const Expense = Schema.Struct({ amount: Amount, what: Schema.NonEmptyString });
```

One schema serves the payload, the row and the answer. Give each amount both limits. Without the lowest, anybody can save -5.00, and an iPhone shows letters, because its number keys have no minus. Without the highest, a few absurd amounts add up to more than `Cents` can hold, and the page of the whole group fails.

The column is `double precision not null check (amount = amount::bigint)`, and `sum(amount)` is a `Cents` again, which the sum of an `integer` or `bigint` column is not. In SQL:

- Where there may be no rows: `coalesce(sum(amount), 0)`.
- An average: `round(avg(amount))`, because `Cents` refuses parts of a cent.
- A multiplication: `sum(round((hours * rate)::numeric))::float8`. Without `numeric`, half a cent rounds to the even side, and the total is not the one of `roundCents`.

## Ask for it

`expense.amount("Amount", euros)` in a form takes what people write: `12`, `12.5`, `12,50`, `1,234.50`, `1.234,50` or `€12`. It takes `1.234` for a thousand only if every language of the browser writes it so, and else asks: "Enter 1234.00 or 1.23". An amount in another currency, such as `$12`, gets "Enter the amount in €". In a story the field is called `Amount (€)`, and a `\u00a0` stands in "CHF 12.50".

Where each club has its own currency, the page hands it to the form:

```ts
const SetFee = form(api.clubs.setFee, (club, { save }, { currency }: { readonly currency: Currency }) => [
	club.fee("Yearly fee", money(currency)),
	save("Save"),
]);
// in the view
SetFee(h, { clubId: club.id, currency: club.currency });
```

Where people choose it in the same form, write `money(club.currency.value ?? "EUR")`.

## Show it

`euros(123450)` is "€1,234.50" in English and "1.234,50 €" in German. A table column takes the same `euros`, `column.amount("Amount", euros)`, and so does a chart, `{ words: euros }`.

- **In a mail or a job, say the language:** `money("EUR", { locale })`, with the `locale` of the reader's [preferences](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md#keep-their-time-zone-language-and-units). Without it, everybody gets the server's.
- **A currency in each row:** keep it as `Currency` from `money.ts` and write `column.amount("Amount", (amount, { currency }) => money(currency)(amount))`. Add up each currency by itself, because `sumCents` knows none. Yen have no cents and dinars have three digits, so `Currency` leaves such ones out.

## Work with it

- `sumCents(amounts)` adds.
- `roundCents(net * 0.23)` makes an amount of what a multiplication gave. The gross is `sumCents([net, tax])`, and what is left `roundCents(billed - paid)`.
- `const [ada, ben] = splitCents(amount, [1, 1])` splits an amount and loses no cent: 10.01 is 5.01 and 5.00, and `[60, 40]` splits it 60 to 40. Split by itself what only some of them had, such as the wine, and add up the shares of each.
- `readAmount(text, ",", euros)` is a `Result` with the `Cents` of an amount in a file, such as a bank statement, whose writer puts that mark before the cents. `CHF 500,00` fails with "other currency".
