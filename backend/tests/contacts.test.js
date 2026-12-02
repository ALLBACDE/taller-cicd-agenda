const request = require('supertest');
const { createApp } = require('../src/app');

let app;

// Cada prueba arranca con una BD en memoria nueva.
beforeEach(() => {
  app = createApp();
});

describe('Salud y tenants', () => {
  test('GET /health responde ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('GET /api/tenants lista los tenants sembrados', async () => {
    const res = await request(app).get('/api/tenants');
    expect(res.status).toBe(200);
    expect(res.body.map((t) => t.id)).toEqual(['empresa-a', 'empresa-b']);
  });
});

describe('Middleware multi-tenant', () => {
  test('sin cabecera x-tenant-id devuelve 400', async () => {
    const res = await request(app).get('/api/contacts');
    expect(res.status).toBe(400);
  });

  test('con un tenant inexistente devuelve 404', async () => {
    const res = await request(app).get('/api/contacts').set('x-tenant-id', 'no-existe');
    expect(res.status).toBe(404);
  });
});

describe('CRUD de contactos', () => {
  test('crea y lista un contacto', async () => {
    const created = await request(app)
      .post('/api/contacts')
      .set('x-tenant-id', 'empresa-a')
      .send({ name: 'Ana López', email: 'ana@correo.com', phone: '8261234567' });
    expect(created.status).toBe(201);
    expect(created.body.id).toBeDefined();

    const list = await request(app).get('/api/contacts').set('x-tenant-id', 'empresa-a');
    expect(list.body).toHaveLength(1);
    expect(list.body[0].name).toBe('Ana López');
  });

  test('rechaza un contacto sin nombre (422)', async () => {
    const res = await request(app)
      .post('/api/contacts')
      .set('x-tenant-id', 'empresa-a')
      .send({ email: 'x@y.com' });
    expect(res.status).toBe(422);
  });

  test('rechaza un correo inválido (422)', async () => {
    const res = await request(app)
      .post('/api/contacts')
      .set('x-tenant-id', 'empresa-a')
      .send({ name: 'Beto', email: 'no-es-correo' });
    expect(res.status).toBe(422);
  });

  test('elimina un contacto', async () => {
    const { body } = await request(app)
      .post('/api/contacts')
      .set('x-tenant-id', 'empresa-a')
      .send({ name: 'Carla' });
    const del = await request(app).delete(`/api/contacts/${body.id}`).set('x-tenant-id', 'empresa-a');
    expect(del.status).toBe(204);
  });
});

describe('Aislamiento entre tenants (la regla más importante)', () => {
  test('empresa-b no ve los contactos de empresa-a', async () => {
    await request(app).post('/api/contacts').set('x-tenant-id', 'empresa-a').send({ name: 'Secreto A' });
    const res = await request(app).get('/api/contacts').set('x-tenant-id', 'empresa-b');
    expect(res.body).toEqual([]);
  });

  test('empresa-b no puede borrar un contacto de empresa-a', async () => {
    const { body } = await request(app)
      .post('/api/contacts')
      .set('x-tenant-id', 'empresa-a')
      .send({ name: 'Protegido' });
    const del = await request(app).delete(`/api/contacts/${body.id}`).set('x-tenant-id', 'empresa-b');
    expect(del.status).toBe(404);

    const list = await request(app).get('/api/contacts').set('x-tenant-id', 'empresa-a');
    expect(list.body).toHaveLength(1);
  });
});
