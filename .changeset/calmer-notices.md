---
"@shivaedev/react": patch
"@shivaedev/admin": patch
"@shivaedev/create-app": patch
"@shivaedev/feedback": patch
---

### Changed

- `@shivaedev/react`: A notice with the same words and the same kind replaces the one before it, so pressing a button again after a refusal no longer piles up cards. Notices that offer an action, such as Undo, each stay.
- `@shivaedev/react`: A notice with `expiresIn` no longer goes while the pointer or the keyboard's focus is on the notices. Its time starts again.
- `@shivaedev/create-app`: The default button of a new app is 44 pixels high on a phone and 36 on a computer, with 14 pixel text, and the main button of the sign-in form takes the full width.
- `@shivaedev/feedback`: The sender's address on a feedback card is a mail link with a subject, so one tap starts the answer.

### Fixed

- `@shivaedev/admin`: A tap on a day of a chart shows its number on a phone.
- `@shivaedev/admin`: Escape cancels the question before a session is ended or a person is deleted, and cancelling puts the focus back on the button that asked.
