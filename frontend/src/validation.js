// Validación del formulario en el cliente (la misma regla que aplica la API).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContact({ name, email }) {
  const errors = {};
  if (!name || !name.trim()) errors.name = 'El nombre es obligatorio';
  if (email && !EMAIL_RE.test(email)) errors.email = 'Correo inválido';
  return errors;
}

export function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}
