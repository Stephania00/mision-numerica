# Misión Numérica — despliegue en 10 minutos

## 1. Base de datos (Supabase) — 3 min
1. Crea cuenta/proyecto gratis en https://supabase.com
2. Ve a **SQL Editor** → New query → pega todo `setup.sql` → **RUN**
3. Ve a **Settings > API** → copia **Project URL** y **anon public key**
4. Pégalos en `config.js` (reemplaza los dos placeholders)

## 2. Deploy en Vercel — 2 min (sin Git, la forma más rápida)
1. Entra a https://vercel.com/new
2. Arrastra la carpeta `mision-numerica` completa a la zona de "Deploy"
   (o usa el botón "Upload" si no te deja arrastrar carpetas)
3. Click **Deploy** → en ~30 segundos tienes tu link, ej:
   `https://mision-numerica.vercel.app`

## 2-alt. Deploy con GitHub (recomendado si vas a seguir editando)
```bash
cd mision-numerica
git init
git add .
git commit -m "Misión Numérica"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/mision-numerica.git
git push -u origin main
```
Luego en https://vercel.com/new → Import Git Repository → selecciona el repo → Deploy.
Framework preset: **Other** (no necesita build, es estático).

## 3. Compartir
- Envía el link de Vercel a las familias (WhatsApp/correo).
- Cada niño entra, escribe su nombre y juega.
- La profesora abre el mismo link → botón **"👩‍🏫 Modo profesora"** (arriba a la derecha)
  → pega la lista de estudiantes esperados → ve en tiempo real quién entró y quién no,
  desde cualquier lugar, sin estar conectada al mismo dispositivo.

## Notas
- No requiere build ni backend propio: es HTML/JS estático + Supabase.
- El anon key de Supabase es público por diseño; las políticas (RLS) en `setup.sql`
  solo permiten leer/escribir nombres y puntajes, nada sensible.
- Para editar rangos de dificultad o modos de juego, todo está en `index.html`
  dentro de la función `generateQuestion`.
- Para probar localmente antes de desplegar: `npm run dev` (levanta un servidor
  estático en http://localhost:5173 usando `npx serve`, sin instalar nada en el
  proyecto). Alternativa sin Node: `python -m http.server 5173`.
- Modo 🎈 Globos Numéricos: si ya tenías Supabase configurado antes de este modo,
  vuelve a correr `setup.sql` completo en el SQL Editor (es seguro re-ejecutarlo,
  usa `if not exists`) para agregar la columna `best_score_balloons`.
