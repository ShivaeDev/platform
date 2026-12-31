---
"@shivaedev/account": minor
"@shivaedev/client": minor
"@shivaedev/form": minor
"@shivaedev/kit": minor
---

### Added

- `@shivaedev/client`: On Effect UI, `state` is what a page or a part remembers, `set({ open: true })` changes it, and `starts` runs a command once the answers are there. Somebody who comes back to the page finds it as they left it.
- `@shivaedev/client`: `sending(command, input)` and `coming(command)` in a view tell what is on its way until the queries show it, so a row leaves or appears at once and comes back by itself when the server refuses.
- `@shivaedev/client`: `send` takes a function that returns an Effect, `about` lets a later answer take the place of one that failed, and `rested(query)` asks once somebody has stopped typing.
- `@shivaedev/client`: `tell("invitation", notice)` puts a notice there that no command caused, and takes it back with `null`.
- `@shivaedev/client`: A list of queries has a list of answers, and an atom without an `AsyncResult` gives its value.
- `@shivaedev/client`: `missing` of a page may be a function of its address.
- `@shivaedev/form`: `formFor((person) => api.diary.of(person).write, …)` is a form that writes for somebody else.

### Breaking

- `@shivaedev/client`: `queryView({ name: "Count", queries, view })` is `part("Count", { queries, view })`. Name its props in `props: { bookId: Schema.Int }`, and draw it with `Count(h, { bookId })` in place of `Count(h, { props: { bookId } })`, or with `Count(h)`. With other props it shows nothing of the last answer until the next one is there. What somebody types into a search goes into `state`, where the last answer stays.
- `@shivaedev/client`: `contractView("Greetings", Hello, (h, api) => …)` is `part("Greetings", { contract: Hello, view: (h, { api }) => … })`.
- `@shivaedev/client`: `failures` of a query or a command is `rejections`, each with the words alone: ``{ NoteLocked: ({ owner }) => `Ask ${owner}.` }``. A rejection of your own needs no entry any more, because its own message is shown.
- `@shivaedev/client`: `live(query)` is gone. Name the query in `queries`, inside `asResult` where the view says itself what it shows until the answer is there.
- `@shivaedev/client`: `sends(command)` is gone. Give a control `runs: send(command, input)`, and in the `update` of a component write `$.run(send(command, input).pipe(Command.match({ onFailure, onSuccess })))`.
- `@shivaedev/client`: The action of a notice is `{ label: "Undo", runs: send(command, input) }` in place of `run: command.run(input)`.
- `@shivaedev/client`: A module that acts for somebody else has no operations of its own on Effect UI. Write `api.diary.mine` or `api.diary.of(person)`.
- `@shivaedev/account`: Its parts for Effect UI take no `props` around what you hand them, and no empty `{}`: `AccountSection(h)` and `DataSection(h, { warning })`.

### Changed

- `@shivaedev/client`: On Effect UI, a refusal stands below the control that was pressed. What could not be sent without a connection shares one notice, whose Retry sends all of it.
- `@shivaedev/kit`: `onDone` arrives in a page or a part of client also when the control has gone by then.

### Fixed

- `@shivaedev/kit`: In a `List` the box of a `Checkbox` stands in front of its words, and a name that takes two lines no longer runs into its hint.
- `@shivaedev/kit`: A `Switch` with a hint in a `List` is written as large as one without.
- `@shivaedev/kit`: What a button, a switch or a box in a row of a `List` could not do stands below the row, and no longer squeezes its words into a narrow column.
