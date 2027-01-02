# @shivaedev/form

You are changing the package that makes a form from a schema. Refreshes and saves arrive while someone is still typing. A command and a view are enough for an app to handle that: the view names fields and words, and the schema decides everything else.

When goals conflict, they win in this order:

1. **How a form reads where an app writes it.** Only agents write these forms, so judge a change by whether the first try compiles and whether the first line of an error names the fix. The engine may be as large as that takes. The maintainer agreed to this look, so ask before you change it.
2. **A person's edits survive.** What the server sends reaches only the fields that nobody has touched, and what somebody types during a save stays. A save never replaces something newer from the server.
3. **What stands on the screen is what is sent.** A field behind a condition is a prop too, a case that isn't chosen is not sent, and a mistake that no field shows is told above the button. An answer about older input never stands beside new input.
4. **The form is plain data.** `Story.explore` finds the orders that nobody thought of, and it only recognises a state it has seen when the model and the arguments of every command hold no function or class instance.
5. **The looks belong to `kit`.** A control is the kit's, with the form's part bound to it.

An error may only appear once the press that took the focus has ended, or the button moves away under the finger. happy-dom has no layout and no half typed dates: try a change of `core` or `draw` in a real Chromium.
