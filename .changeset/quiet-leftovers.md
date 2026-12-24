---
"@shivaedev/server": patch
"@shivaedev/webhooks": patch
---

### Changed

- `@shivaedev/server`: The Jobs page no longer lists "Mail new errors", the host's own queue. In an app without a mailer that row never did anything. In an app with one, the mail still goes out, and one that cannot be sent shows up on the Errors page.
- `@shivaedev/webhooks`: `Webhook receipt failed` in the log now has the `webhook.source` and the `webhook.delivery`, so you know which delivery to send again.
