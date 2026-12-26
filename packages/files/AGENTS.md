# @shivaedev/files

This package lets a Platform application keep bytes under a name outside its database, without knowing that S3 is behind it. The application owns the names, what the bytes mean and who may read them. This package owns the two operations, the signature on each request and the settings of the bucket.

`Files` is the port: the bucket stands behind it in production and a map in an application's stories. Keep it as small as its users need. A list, a deletion, a signed link or a stream comes with the application that uses it. Rows, and anything that has to change together with a row, belong in PostgreSQL.

The signature is our own code, because it is short and an SDK is not. `src/test-support/fakeBucket.ts` computes it a second time, with other means and from the request that arrives. Never let the two share code, and when you change either, try the package once against an S3 server that is not ours, such as MinIO.

When goals conflict, a file that is never lost without a word comes first: a refusal or an outage must not look like a missing file, since an application may start over when there is none. Then the secret stays out of logs and failures, then comes less code.
