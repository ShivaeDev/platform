# @shivaedev/webhooks

This package owns the receiving boundary for signed webhooks: one route verifies raw bytes, records a delivery and queues typed work. Applications register sources and event schemas, choose queues, and run their domain work in workers.

Atomic receipt and job persistence wins first, then bounded bodies and credential privacy, then convenience. Keep provider verification in the provider package; a strategy reads the delivery's id and event from the headers and never guesses them from the payload.

The receipt is an inbox record, not an event journal.
