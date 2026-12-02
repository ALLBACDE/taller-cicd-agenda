# Agenda SaaS Multi-Tenant — CI/CD en Ubuntu

Agenda de contactos multi-tenant (Node/Express + SQLite en memoria + React/Vite) con un pipeline
de **GitHub Actions** que prueba cada cambio y lo despliega con **Docker** en una máquina Ubuntu
propia (runner self-hosted).

```
git push ──► GitHub: npm ci · lint · pruebas ──► ✓ ──► Ubuntu: docker build · docker run · /health
```

- Pipeline: `.github/workflows/pipeline.yml`
- Guía del taller paso a paso: `docs/GUIA_TALLER.md`
- App desplegada: http://localhost:8080

## Correr en local sin pipeline

```bash
docker build -t agenda-saas .
docker run -d --name agenda-saas -p 8080:3000 agenda-saas
```

Pruebas del backend: `cd backend && npm install && npm test`
