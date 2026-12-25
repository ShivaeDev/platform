---
"@shivaedev/email": minor
---

### Breaking

- `resendMailerLayer()` reads `RESEND_API_KEY` and takes no `Config` for a key of another name. Name the setting `RESEND_API_KEY` and use `mailerLayer(mailLook)`.

### Changed

- The mailer that prints to the terminal no longer writes a redacted log record in a deployment. `mailerLayer` never picks it there.
