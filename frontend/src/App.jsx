import { useEffect, useState } from 'react';
import { validateContact, initials } from './validation.js';

const empty = { name: '', email: '', phone: '' };

export default function App() {
  const [tenants, setTenants] = useState([]);
  const [tenant, setTenant] = useState('');
  const [contacts, setContacts] = useState([]);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [version, setVersion] = useState('');

  const api = (path, options = {}) =>
    fetch(path, {
      ...options,
      headers: { 'Content-Type': 'application/json', 'x-tenant-id': tenant, ...options.headers },
    });

  useEffect(() => {
    fetch('/api/tenants').then((r) => r.json()).then((list) => {
      setTenants(list);
      if (list.length) setTenant(list[0].id);
    });
    fetch('/health').then((r) => r.json()).then((h) => setVersion(h.version));
  }, []);

  useEffect(() => {
    if (!tenant) return;
    api('/api/contacts').then((r) => r.json()).then(setContacts);
  }, [tenant]);

  async function addContact(e) {
    e.preventDefault();
    const errs = validateContact(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const res = await api('/api/contacts', { method: 'POST', body: JSON.stringify(form) });
    if (res.ok) {
      const created = await res.json();
      setContacts((c) => [...c, created].sort((a, b) => a.name.localeCompare(b.name)));
      setForm(empty);
    }
  }

  async function removeContact(id) {
    const res = await api(`/api/contacts/${id}`, { method: 'DELETE' });
    if (res.ok) setContacts((c) => c.filter((x) => x.id !== id));
  }

  return (
    <main className="wrap">
      <header>
        <h1>Agenda SaaS 🚀 Taller CI/CD</h1>
        <label>
          Tenant:&nbsp;
          <select value={tenant} onChange={(e) => setTenant(e.target.value)}>
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </label>
      </header>

      <form onSubmit={addContact} className="card">
        <input placeholder="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        {errors.name && <small>{errors.name}</small>}
        <input placeholder="Correo" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        {errors.email && <small>{errors.email}</small>}
        <input placeholder="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <button type="submit">Agregar contacto</button>
      </form>

      <ul className="list">
        {contacts.length === 0 && <li className="emptyMsg">Sin contactos para este tenant.</li>}
        {contacts.map((c) => (
          <li key={c.id} className="card row">
            <span className="avatar">{initials(c.name)}</span>
            <div>
              <strong>{c.name}</strong>
              <div className="muted">{[c.email, c.phone].filter(Boolean).join(' · ')}</div>
            </div>
            <button className="ghost" onClick={() => removeContact(c.id)}>Eliminar</button>
          </li>
        ))}
      </ul>

      <footer className="muted">Versión desplegada: <code>{version}</code></footer>
    </main>
  );
}
