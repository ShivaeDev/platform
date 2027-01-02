# Release

`release` takes the app to testers. People's phones and a store account hang on it, so it leans to the safe side everywhere.

- **It finds what is missing before the first minute of building** and names every problem with its remedy, because a first release fails on accounts and keys and not on code.
- **It judges the signed file,** not the project it came from.
- **It names no track but internal testing,** stops while a release on another track waits for somebody, and never claims to know what a store holds when an answer is missing.
- **Secrets stay in the Keychain, in 1Password and in files outside the repository.** The keystore's password is never in a file: a Mac has it in its Keychain, and Linux asks 1Password. No secret goes into an argument, a file or a message, and what a tool printed is cleaned before it is cut or shown.

The steps that look odd, such as the local signature on the iOS archive, come from real uploads, so find out what one prevents before you remove it. No test here reaches a store: a change to a request or to an upload needs a real one before it counts as proven.
