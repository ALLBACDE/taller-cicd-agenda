const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { createDb } = require('./db');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createApp({ db = createDb(), staticDir } = {}) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // ---- Salud: lo usa el pipeline de CD para el smoke test ----
  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      version: process.env.APP_VERSION || 'dev',
    });
  });

  // ---- Lista pública de tenants (para el selector del frontend) ----
  app.get('/api/tenants', (req, res) => {
    res.json(db.prepare('SELECT id, name FROM tenants ORDER BY name').all());
  });

  // ---- Middleware multi-tenant: exige la cabecera x-tenant-id ----
  function requireTenant(req, res, next) {
    const tenantId = req.header('x-tenant-id');
    if (!tenantId) {
      return res.status(400).json({ error: 'Falta la cabecera x-tenant-id' });
    }
    const tenant = db.prepare('SELECT id FROM tenants WHERE id = ?').get(tenantId);
    if (!tenant) {
      return res.status(404).json({ error: 'Tenant no encontrado' });
    }
    req.tenantId = tenantId;
    return next();
  }

  const router = express.Router();
  router.use(requireTenant);

  router.get('/', (req, res) => {
    const rows = db
      .prepare('SELECT id, name, email, phone FROM contacts WHERE tenant_id = ? ORDER BY name')
      .all(req.tenantId);
    res.json(rows);
  });

  router.post('/', (req, res) => {
    const { name, email = null, phone = null } = req.body || {};
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(422).json({ error: 'El nombre es obligatorio' });
    }
    if (email && !EMAIL_RE.test(email)) {
      return res.status(422).json({ error: 'Correo inválido' });
    }
    const info = db
      .prepare('INSERT INTO contacts (tenant_id, name, email, phone) VALUES (?, ?, ?, ?)')
      .run(req.tenantId, name.trim(), email, phone);
    return res.status(201).json({ id: info.lastInsertRowid, name: name.trim(), email, phone });
  });

  router.delete('/:id', (req, res) => {
    // El WHERE incluye tenant_id: un tenant nunca puede borrar contactos de otro.
    const info = db
      .prepare('DELETE FROM contacts WHERE id = ? AND tenant_id = ?')
      .run(req.params.id, req.tenantId);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Contacto no encontrado' });
    }
    return res.status(204).end();
  });

  app.use('/api/contacts', router);

  // ---- En producción, el mismo contenedor sirve el frontend compilado ----
  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get('*', (req, res) => res.sendFile(path.join(staticDir, 'index.html')));
  }

  return app;
}

module.exports = { createApp };
