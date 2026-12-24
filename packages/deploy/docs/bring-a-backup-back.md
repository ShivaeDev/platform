# Bring a database back from a backup

`databaseService` has Railway back up the database's disk every day, week and month. Railway keeps a daily backup for 6 days, a weekly one for 27 and a monthly one for 89. A backup is the whole database at one moment: whatever was written later is not in it, and neither is a table that a later deploy added.

Do not run `railway config apply` before you are done. The app's Railway file describes the whole project, so it would remove a copy, and it would mount an empty disk where it does not find the name it knows.

## Some data is wrong or gone, and the app still runs

1. In the database's service, open **Backups**, take the newest backup from before the mistake, and choose **Restore into new service** from its menu. The live database stays as it is.
2. The staged change may only add one service and one volume. If it changes or removes anything else, discard it. Then deploy it. For a database whose largest table has 1.3 million rows, Railway took five and a half minutes to prepare the copy and 15 seconds to start it.
3. Look at the rows you miss in the copy's **Data** tab, and count them with `select count(*)`. The numbers of rows that PostgreSQL estimates are 0 after a restore.
4. Copy those rows into the live database with `pg_dump --data-only --table` and `psql`. The copy answers only inside the project and takes the live database's user and password, so give it a TCP proxy for that time.
5. Check the app, then delete the copy and its volume, and only those.

## The database is lost

1. Choose **Restore** on the newest good backup and deploy the staged change. Railway mounts the backup as a new volume in the same service, so the app finds its database under the same address. The old volume stays in the project, unmounted, with everything up to the loss.
2. Check the app, and tell the people who use it from which hour on their entries are missing.
3. The new volume is named after the backup's date. Put that name into the `volume` of `databaseService`, and apply again only once `railway config plan` shows no change to the database.
4. Delete the old volume when nobody needs anything from it any more.
