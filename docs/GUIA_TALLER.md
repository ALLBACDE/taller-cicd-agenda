# Taller: CI/CD en Ubuntu con GitHub Actions y Docker

**Proyecto:** Agenda SaaS Multi-Tenant (Tecnologías de Desarrollo de Software)
**Expositor:** Luis
**Duración:** ~25 minutos
**Necesitas:** Ubuntu (22.04 o 24.04), internet y una cuenta de GitHub.

> **Idea del taller:** haces `git push`, GitHub prueba tu código y, si todo pasa,
> **tu propia máquina Ubuntu** actualiza la app sola. Si hay un error, nada se despliega.

```
git push ──► GitHub: npm ci · lint · pruebas ──► ✓ ──► Tu Ubuntu: docker build · docker run · /health
                                               └─► ✗ ──► no se despliega nada
```

Todo el pipeline está en un solo archivo: `.github/workflows/pipeline.yml`.

---

## Parte 1 — Preparar Ubuntu (una vez, ~10 min, hacerlo ANTES del taller)

### 1.1 Instalar Docker, Git y curl

```bash
sudo apt update
sudo apt install -y docker.io git curl
sudo systemctl enable --now docker

# Permitir que tu usuario use Docker sin sudo
sudo usermod -aG docker $USER
newgrp docker

# Comprobar
docker run --rm hello-world
```

Si `docker run` dice *permission denied*, cierra sesión y vuelve a entrar.

### 1.2 Subir el proyecto a GitHub

1. En GitHub crea un repositorio nuevo llamado `agenda-saas-cicd` (vacío, sin README).
2. En Ubuntu:

```bash
unzip agenda-saas-cicd.zip
cd agenda-saas-cicd
git init -b main
git add .
git commit -m "Agenda SaaS con CI/CD"
git remote add origin https://github.com/<tu-usuario>/agenda-saas-cicd.git
git push -u origin main
```

> Git te pedirá usuario y contraseña: la contraseña es un **token**
> (GitHub → Settings → Developer settings → Personal access tokens → *Generate new token (classic)*
> con permiso `repo` y `workflow`).

Ve a la pestaña **Actions** del repo: el job `pruebas` debe salir en verde ✅ y el job
`desplegar` se queda **esperando** un runner. Es normal: falta el paso 1.3.

### 1.3 Convertir tu Ubuntu en runner de GitHub

Un *runner* es un programa que se queda escuchando a GitHub y ejecuta los jobs en tu máquina.

1. En el repo: **Settings → Actions → Runners → New self-hosted runner**.
2. Elige **Linux** y **x64**.
3. GitHub te muestra unos comandos. **Cópialos tal cual** (traen la versión y un token que caduca
   en una hora). Se ven así:

```bash
mkdir actions-runner && cd actions-runner
curl -o actions-runner-linux-x64-X.Y.Z.tar.gz -L https://github.com/actions/runner/releases/...
tar xzf ./actions-runner-linux-x64-X.Y.Z.tar.gz
./config.sh --url https://github.com/<tu-usuario>/agenda-saas-cicd --token <TOKEN>
```

4. En `config.sh` presiona **Enter** a todas las preguntas.
5. Arráncalo:

```bash
./run.sh
```

Debe decir `Listening for Jobs`. **Deja esta terminal abierta** durante el taller.

En unos segundos GitHub mandará el job `desplegar` que estaba esperando.
Cuando termine, abre **http://localhost:8080** — ahí está la Agenda.

### 1.4 Ensayo rápido

```bash
docker ps                          # debe aparecer el contenedor agenda-saas
curl localhost:8080/health         # {"status":"ok","version":"<hash>"}
```

El `version` es el hash corto del último commit: así sabes qué código está en línea.

---

## Parte 2 — Guion del taller (25 min)

### Bloque 1 · ¿Qué es CI/CD? (4 min) — diapositivas 1–4

- **CI (Integración Continua):** cada cambio se prueba solo, en una máquina limpia.
- **CD (Despliegue Continuo):** si pasa las pruebas, se publica solo.
- **Pregunta al grupo:** "¿Quién ha entregado un proyecto que dejó de funcionar al subirlo?"

### Bloque 2 · El proyecto (3 min) — diapositivas 5–6

Abre **http://localhost:8080**:

1. Elige **Empresa A** y agrega un contacto.
2. Cambia a **Empresa B**: no aparece. Esa es la regla multi-tenant.

### Bloque 3 · El pipeline (6 min) — diapositivas 7–10

Abre en pantalla:

1. `backend/tests/contacts.test.js` → la prueba **"empresa-b no ve los contactos de empresa-a"**.
2. `.github/workflows/pipeline.yml`:
   - `on: push / pull_request` → cuándo corre.
   - Job `pruebas` → `runs-on: ubuntu-latest` (servidor de GitHub).
   - Job `desplegar` → `needs: pruebas` y `runs-on: self-hosted` (**mi laptop**).
3. Señala la terminal del runner: ahí van a aparecer los jobs en vivo.

### Bloque 4 · DEMO: romper y arreglar (9 min) — diapositiva 11

**Paso 1 – Meter un bug** (simula que alguien olvidó filtrar por empresa).
Abre `backend/src/app.js` y busca la línea:

```js
.prepare('SELECT id, name, email, phone FROM contacts WHERE tenant_id = ? ORDER BY name')
.all(req.tenantId);
```

Déjala así:

```js
.prepare('SELECT id, name, email, phone FROM contacts ORDER BY name')
.all();
```

```bash
git commit -am "Optimiza listado"
git push
```

**Paso 2 – Ver cómo se frena:**

- Pestaña **Actions**: el job `pruebas` sale en ❌ rojo.
- Abre el log: falla **"empresa-b no ve los contactos de empresa-a"** (1 de 10 pruebas).
- El job `desplegar` sale **Skipped**: la terminal del runner no recibe nada.
- Recarga http://localhost:8080: la app sigue con la versión buena. **El bug nunca llegó.**

> **Pregunta al grupo:** "¿Qué pasaría si esto llega a producción con clientes reales?"

**Paso 3 – Arreglar y desplegar:**

```bash
git revert --no-edit HEAD
```

Y como cambio visible, en `frontend/src/App.jsx` cambia:

```jsx
<h1>Agenda SaaS</h1>    →    <h1>Agenda SaaS 🚀 Taller CI/CD</h1>
```

```bash
git commit -am "Título del taller"
git push
```

- **Actions:** `pruebas` ✅ → `desplegar` arranca.
- **Terminal del runner:** aparece `Running job: desplegar`.
- En otra terminal puedes mostrar `docker ps` antes y después.
- Recarga http://localhost:8080: **título nuevo** y en el pie la **versión nueva** (hash del commit).

### Bloque 5 · Cierre (3 min) — diapositiva 12

- Un `git push` → pruebas → despliegue, sin tocar nada a mano.
- Si las pruebas fallan, no se despliega.
- **Rollback:** `git revert` del commit malo y `git push`; el pipeline vuelve a desplegar.
- Preguntas.

---

## Plan B (si falla el internet)

Todo esto funciona sin GitHub:

```bash
# Pruebas en local (necesita Node 20+)
cd backend && npm install && npm test

# Desplegar a mano lo mismo que hace el pipeline
docker build -t agenda-saas:local .
docker rm -f agenda-saas; docker run -d --name agenda-saas -p 8080:3000 agenda-saas:local
```

Para instalar Node 22 en Ubuntu:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

Lleva también capturas de: Actions en rojo, Actions en verde y la app con el título nuevo.

---

## Problemas comunes

| Síntoma | Solución |
|---|---|
| `desplegar` se queda en *Queued* | El runner no está corriendo: `cd actions-runner && ./run.sh` |
| `permission denied ... docker.sock` en el job | Faltó `sudo usermod -aG docker $USER`; reinicia sesión y vuelve a lanzar `./run.sh` |
| `port is already allocated` | Otro programa usa el 8080: `docker ps` y detenlo, o cambia `-p 8080:3000` en `pipeline.yml` |
| El primer `docker build` tarda | Normal: descarga la imagen de Node la primera vez; después usa caché |
| Los contactos se borran al desplegar | Es esperado: la base de datos es SQLite **en memoria** |

## Al terminar el taller

Para quitar el runner: en GitHub → Settings → Actions → Runners → eliminarlo, y en Ubuntu:

```bash
cd actions-runner && ./config.sh remove --token <TOKEN que te da GitHub>
docker rm -f agenda-saas
```

> **Seguridad:** el job `desplegar` solo corre en `push` a `main`, nunca en Pull Requests,
> así que código de otras personas no se ejecuta en tu máquina sin que tú lo aceptes.
