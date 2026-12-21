---
"@shivaedev/react": minor
---

### Breaking

- `QueryView` shows a query's defect in place, with the application's failure wording and Retry, instead of throwing it to the route's failure screen. The rest of the page and its unsaved input stay, and the crash is still reported to `POST /_platform/errors`. `prerenderPages` still fails for a marketing page whose query crashes. An app that caught a query's crash in an error boundary around `QueryView` can delete that boundary, or render `query.cause` itself where the crash must replace the page.
