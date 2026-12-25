# The protocol of the heavy lock

For somebody who writes another program that takes the same lock. It must use the same path, the same file and the same rules. To use the lock, read the [README](../README.md).

## The file

One JSON object with its keys in this order, without spaces between them and without a newline at the end. It is spread out here to be read; [this file](https://github.com/ShivaeDev/platform/blob/main/packages/heavy-lock/src/test-support/fixtures/reference-holder.lock) has the exact bytes:

```json
{
	"id": "3f1c9a52-0d4e-4b8f-9a71-5c2e8d6b4f10",
	"pid": 4242,
	"processStartedAt": "Sat Sep 26 12:00:00 2026",
	"command": "pnpm --filter \"@shivaedev/*\" test",
	"cwd": "/repo/checkout",
	"startedAtMs": 1790409600123
}
```

| Field              | Meaning                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------- |
| `id`               | A new random UUID for each hold                                                                         |
| `pid`              | The process that holds the lock and waits for its command                                               |
| `processStartedAt` | When that process started, as `LC_ALL=C ps -o lstart= -p <pid>` prints it, without the spaces around it |
| `command`          | What a waiting command shows. The command line joins the program and its arguments with spaces.         |
| `cwd`              | The directory of the holder                                                                             |
| `startedAtMs`      | When it took the lock, in milliseconds since 1970                                                       |
| `branch`           | The Git branch, last in the file. It may be missing, and it says nothing about who holds the lock.      |

**A holder is alive** only when `ps` succeeds for its `pid` and prints exactly `processStartedAt`. The number alone is not enough, because the system gives it to a new process later. A file that nobody can read names no living holder.

## Take the lock

1. The path is `HEAVY_PROCESS_LOCK`, or else `HOME/.cache/heavy-process.lock`. Make its directory when it is missing.
2. Read the start time of your own process. When there is no `ps`, touch nothing, say so on stderr and run the command without the lock. When `ps` runs but gives no start time, fail before you start the command.
3. Write the whole file to `<lock>.<id>.draft`, make a hard link from the draft to `<lock>`, and remove the draft. Remove it also after a failure or an interruption. When that fails, fail too. A lock that you had already linked is then cleared by the next one, once your process has ended.
4. When `<lock>` exists and its holder is alive, wait and try again. Never take the lock from it.
5. When its holder is not alive, create the directory `<lock>.reclaim`. Creating it is the gate: when it exists already, somebody else is clearing, so wait and try again. Clearing takes milliseconds: a gate older than ten seconds was left by a process that was killed, so remove it and try again.
6. Behind the gate, read `<lock>` again. Remove it only when it still names the same dead holder or still cannot be read. Then remove the gate and start again at step 3. Let nothing interrupt you between the creation of the gate and its removal.

**Every program that shares the path has to use the gate.** One that moves the file away before it has looked can let two holders in.

## Give it back

Remove `<lock>` only when it still holds your own `id`. When a removal fails, report it and fail.

## Run under a lock that is already held

A holder gives its child `HEAVY_PROCESS_LOCK_ID=<id>` and `HEAVY_PROCESS_LOCK=<path>`. A program whose `HEAVY_PROCESS_LOCK_ID` is the `id` in the file runs at once, and gives nothing back. When the file is gone or names another, it takes the lock like everybody else.

When `CI` is set and not empty, take no lock and give the child no `id`.
