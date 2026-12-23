/* Cache the serialized response, including the time this version was built.
   SQLite's data_version observes commits from other connections. total_changes
   observes writes through this connection, including background quote updates.
   Both are read inside the same read transaction as the bundle. */
export function createBundleReader(db, buildBundle) {
  const version = db.prepare('PRAGMA data_version').pluck();
  const changes = db.prepare('SELECT total_changes()').pluck();
  let cached;
  const read = db.transaction(() => {
    const external = version.get();
    const local = changes.get();
    if (cached && external === cached.external && local === cached.local) return cached;
    const body = Buffer.from(JSON.stringify(buildBundle()));
    return { external, local, body };
  });
  return () => {
    // Never publish uncommitted data to subsequent requests after a rollback.
    if (db.inTransaction) return Buffer.from(JSON.stringify(buildBundle()));
    cached = read();
    return cached.body;
  };
}
