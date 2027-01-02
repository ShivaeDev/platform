# Changelog

## 0.7.4 - 2027-01-02

### Changed

- Update `@shivaedev/client` from 0.14.1 to 0.15.0.
- Update `@shivaedev/contract` from 0.92.4 to 0.92.5.
- Update `@shivaedev/form` from 0.39.0 to 0.40.0.
- Update `@shivaedev/identity` from 0.92.2 to 0.93.0.
- Update `@shivaedev/kit` from 0.10.2 to 0.11.0.

## 0.7.3 - 2027-01-02

### Changed

- Update `@shivaedev/client` from 0.14.0 to 0.14.1.
- Update `@shivaedev/contract` from 0.92.3 to 0.92.4.
- Update `@shivaedev/form` from 0.38.0 to 0.39.0.
- Update `@shivaedev/identity` from 0.92.1 to 0.92.2.
- Update `@shivaedev/kit` from 0.10.1 to 0.10.2.

## 0.7.2 - 2027-01-02

### Changed

- Update `@shivaedev/client` from 0.13.1 to 0.14.0.
- Update `@shivaedev/contract` from 0.92.2 to 0.92.3.
- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.
- Update `@shivaedev/form` from 0.37.0 to 0.38.0.
- Update `@shivaedev/identity` from 0.92.0 to 0.92.1.
- Update `@shivaedev/kit` from 0.10.0 to 0.10.1.

## 0.7.1 - 2027-01-02

### Changed

- The form for a new password says that it also disconnects the person's programs, and the one for a new address says "email" where it said "mail". An empty password field says "Enter your password." on every page that asks for one, where it said "Required".

## 0.7.0 - 2027-01-01

### Breaking

- `SignedOutPage` has one more page, `ConfirmEmailSignIn`. A frame that words or draws each page by its name adds it.

## 0.6.6 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.11.0 to 0.12.0.
- Update `@shivaedev/contract` from 0.91.1 to 0.92.0.
- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.
- Update `@shivaedev/form` from 0.36.2 to 0.36.3.
- Update `@shivaedev/identity` from 0.89.1 to 0.90.0.
- Update `@shivaedev/kit` from 0.8.1 to 0.9.0.

## 0.6.5 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.10.0 to 0.11.0.
- Update `@shivaedev/contract` from 0.91.0 to 0.91.1.
- Update `@shivaedev/form` from 0.36.1 to 0.36.2.
- Update `@shivaedev/identity` from 0.89.0 to 0.89.1.
- Update `@shivaedev/kit` from 0.8.0 to 0.8.1.

## 0.6.4 - 2027-01-01

### Changed

- The download says "Everything that goes with your account, as one file", because what a group keeps is not in it.

## 0.6.3 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.8.1 to 0.9.0.
- Update `@shivaedev/contract` from 0.90.0 to 0.90.1.
- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.
- Update `@shivaedev/form` from 0.35.1 to 0.36.0.
- Update `@shivaedev/identity` from 0.88.0 to 0.88.1.
- Update `@shivaedev/kit` from 0.7.1 to 0.7.2.

## 0.6.2 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.8.0 to 0.8.1.
- Update `@shivaedev/contract` from 0.89.1 to 0.90.0.
- Update `@shivaedev/form` from 0.35.0 to 0.35.1.
- Update `@shivaedev/identity` from 0.87.1 to 0.88.0.
- Update `@shivaedev/kit` from 0.7.0 to 0.7.1.

## 0.6.1 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.7.0 to 0.8.0.
- Update `@shivaedev/contract` from 0.89.0 to 0.89.1.
- Update `@shivaedev/form` from 0.34.1 to 0.35.0.
- Update `@shivaedev/identity` from 0.87.0 to 0.87.1.
- Update `@shivaedev/kit` from 0.6.0 to 0.7.0.

## 0.6.0 - 2027-01-01

### Added

- `TimeZoneNote(h)` offers somebody who has moved the time zone of their device. It shows nothing while the two agree.

## 0.5.0 - 2027-01-01

### Added

- The button that leads to GitHub carries GitHub's mark, as the one to Google carries Google's.
- The buttons for Google show in the installed app too.

### Fixed

- `ProviderButton` stays off while the browser leaves for the provider's page. It worked again at once, so a second press started a second sign-in.

### Breaking

- Its parts for Effect UI take no `props` around what you hand them, and no empty `{}`: `AccountSection(h)` and `DataSection(h, { warning })`.

## 0.4.0 - 2026-12-31

### Breaking

- `SignOutButton` is gone. Write `Button(h, "Sign out", { runs: SignOut.make() })`, with `SignOut` from `@shivaedev/client/ui/SignOut.ts`.

## 0.3.0 - 2026-12-31

### Added

- `accountPages(AppRoute, frame)` makes the pages to sign in, sign up, choose a new password and confirm an address, for each of `accountRoutes` that your app has. One function of yours draws them all in your look.
- `PasswordRow`, `SignOutButton` and `UnconfirmedNote` stand on any page or in the menu. A link to your account page that ends with `#delete-account` opens the dialog to delete the account.

### Breaking

- `AccountSection` and `DataSection` find `auth` and the contract in the running app. Delete `accountSections({ … })`, import both from files of their own and write `DataSection(h, { props: { warning } })` with the words that were `goes`.
- `signInWays` and `confirmEmail` are gone. Spread `accountRoutes` into `Route.union` and `accountPages(AppRoute)` into the pages instead of your own pages to sign in and sign up.

## 0.2.0 - 2026-12-31

### Added

- `confirmEmail` is the page at `/confirm-email` for an app on Effect UI, where the links in the mails about an address lead.

### Fixed

- The confirmation page says that a link is for another account than the one that is signed in.

## 0.1.0 - 2026-12-31

### Added

- The account page of an app on Effect UI. `accountSections` draws the changes of name, email address, password and sign-in accounts, the download of the person's data and the deletion of the account, and `signInWays` the buttons that sign in with a provider.
