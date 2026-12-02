import { describe, expect, test } from 'vitest';
import { validateContact, initials } from './validation.js';

describe('validateContact', () => {
  test('acepta un contacto válido', () => {
    expect(validateContact({ name: 'Ana', email: 'ana@correo.com' })).toEqual({});
  });

  test('exige nombre', () => {
    expect(validateContact({ name: '  ' }).name).toBeDefined();
  });

  test('detecta correo inválido', () => {
    expect(validateContact({ name: 'Ana', email: 'ana@' }).email).toBeDefined();
  });
});

describe('initials', () => {
  test('toma las dos primeras iniciales', () => {
    expect(initials('luis palacios rodríguez')).toBe('LP');
  });
});
