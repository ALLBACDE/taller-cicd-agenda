const Database = require('better-sqlite3');

// Crea una base de datos SQLite en memoria.
// Cada llamada devuelve una BD nueva (útil para que cada prueba arranque limpia).
function createDb() {
  const db = new Database(':memory:');

  db.exec(`
    CREATE TABLE tenants (
      id   TEXT PRIMARY KEY,
      name TEXT NOT NULL
    );

    CREATE TABLE contacts (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id TEXT    NOT NULL REFERENCES tenants(id),
      name      TEXT    NOT NULL,
      email     TEXT,
      phone     TEXT
    );

    CREATE INDEX idx_contacts_tenant ON contacts(tenant_id);
  `);

  const seed = db.prepare('INSERT INTO tenants (id, name) VALUES (?, ?)');
  seed.run('empresa-a', 'Empresa A');
  seed.run('empresa-b', 'Empresa B');

  return db;
}

module.exports = { createDb };
