# @shivaedev/money

You are changing how every app reads, adds up and shows amounts of money. Agents write the apps, and a wrong amount looks like a right one, so nobody reports it.

When goals conflict, they win in this order:

1. **No amount is silently wrong.** Text that could mean two amounts is refused, and the form asks again. A share or a sum loses no cent.
2. **The first try compiles and is right.** One schema, `Cents`, serves payload, row, answer and sum, and its brand stays a number, so arithmetic is native.
3. **Effect and Intl stay visible.** What an amount looks like comes from Intl. The only lists here are the currencies with two digits and, for reading, the signs that people type.

`form`, `table` and `chart` know `Cents` by its brand, and the form finds in the annotation `asText` how somebody types it, so none of them depends on this package. Whoever renames one of the two changes those packages as well.

The laws in `laws.unit.spec.ts` try every currency in 38 languages. Add a language or a way of writing there before you change the reader.
