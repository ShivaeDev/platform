---
"@shivaedev/test-kits": minor
---

### Added

- The Discord fake's messages take `embeds`, `components`, `allowed_mentions` and `message_reference` with optional `content`. They read back with `author`, `timestamp`, `edited_timestamp`, `attachments` and `flags`, and replies carry their `referenced_message`. History pages newest first with `limit`, `before` and `after`. `addMessage` seeds another author's message with attachments and reactions. Discord's refusals for an empty message, conflicting allowed mentions, a reply to an unknown message and an edit of another author's message are modelled.
- `fakeDiscord().interact(...)` dispatches `INTERACTION_CREATE` over the gateway. The interaction callback (types 1, 4, 5, 6, 7 and 9), `PATCH /webhooks/:app/:token/messages/@original` and follow-ups through `POST /webhooks/:app/:token` work for it, and a second callback is refused.

### Changed

- The Discord fake answers an edit or delete of an unknown message with Discord's `Unknown Message` error (code 10008); deleting one used to answer 204.
