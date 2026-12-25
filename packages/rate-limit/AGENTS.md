# @shivaedev/rate-limit

This package lets an application express a budget per key once. Applications own key names, identity and policy; the package owns atomic admission and a typed refusal that says when to come back.

Atomicity comes first, native Effect services and clocks second, and a small API third. A window starts with its first call, and a refusal does not extend it. A count must survive the failure of the work it guards, so `rateLimit` never joins the caller's transaction.
