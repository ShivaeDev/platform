# @shivaedev/form

You are changing the package that keeps a form's input values, decoded submission and server baseline together. Inputs hold strings and optional values; services need domain values; refreshes and saves arrive while someone is still typing. One Schema and one form session should be enough to handle that without a second validation model or lost edits.

## Which way to lean

When goals conflict, they win in this order:

1. **Native Schema and atoms stay visible.** Schema owns decoding and validation. The caller supplies an atom runtime when application services are needed; failures keep their typed channel. Do not add a parallel schema, runtime or submission engine.
2. **A person's edits survive.** Receive server values per field, keep an edited field, and retain edits made during a save. A save must not replace a newer received baseline. Revert has one meaning: restore that baseline.
3. **Input and domain values stay distinct.** Fields hold encoded values, handlers receive decoded values, and a submission carries the encoded snapshot captured before decoding. By default, success accepts that snapshot. An explicit `savedValues` mapping applies normalized server values while preserving later edits and newer received baselines.
4. **Feedback belongs to the value it describes.** An answer about older input, from the schema or the server, must not attach to new input. Schema and submit handlers alone decide validity.
5. **One small form model.** Keep the core independent of React and adapt it with thin hooks. Edit nested values through typed paths in the same form session, report feedback by path, and follow the rows of a top-level array by their `id`. Receive, save and revert retain a baseline per top-level field. Query acquisition, entity identity and create/edit orchestration belong to `react`; UI wording, input rendering and the end of an editing session belong to the application, and drafts never move between entities, sessions or devices. Independent nested sessions require a maintainer scope decision.

## The form on Effect UI

`src/ui` is the same promise for Effect UI, and it replaces the React half once every app has moved. Until then the React half only gets fixes. A form there is a command and a view: the view names fields and words, the schema decides everything else.

What wins there, in this order:

1. **How a form reads where an app writes it.** Only agents write these forms, so judge a change by whether the first try compiles and whether the first line of an error names the fix. The engine may be as large as that takes. The maintainer agreed to this look, so ask before you change it.
2. **What stands on the screen is what is sent.** A field behind a condition is a prop too, a case that isn't chosen is not sent, and a mistake that no field shows is told above the button.
3. **The form is plain data.** `Story.explore` finds the orders that nobody thought of, and it only recognises a state it has seen when the model and the arguments of every command hold no function or class instance.
4. **The looks belong to `kit`.** A control is the kit's, with the form's part bound to it.

An error may only appear once the press that took the focus has ended, or the button moves away under the finger. happy-dom has no layout and no half typed dates: try a change of `core` or `draw` in a real Chromium.
