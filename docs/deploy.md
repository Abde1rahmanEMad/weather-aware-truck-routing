# Put the app online

The backend runs on Render and the web page on Vercel. Both have free plans.

## 1. Backend on Render

1. Sign in at https://render.com with GitHub.
2. Choose **New > Blueprint** and pick this repository. Render reads `render.yaml`.
3. It asks for two values:
   - `CORS_ALLOWED_ORIGINS`: type `http://localhost:5173` for now. Step 3 replaces it.
   - `MAPBOX_TOKEN`: a Mapbox server token, or a single space to use the free OSRM routes.
4. When it is live, open `https://YOUR-SERVICE.onrender.com/api/health/`. It should say `ok`.

## 2. Web page on Vercel

1. Sign in at https://vercel.com with GitHub.
2. Choose **Add New > Project** and pick this repository.
3. Set **Root Directory** to `frontend`. Vercel recognises Vite and fills in the rest.
4. Add the environment variable `VITE_API_URL` = `https://YOUR-SERVICE.onrender.com`.
5. Deploy, then copy the address of the page.

## 3. Connect them

In Render, open the service, go to **Environment**, set `CORS_ALLOWED_ORIGINS` to the address of
the Vercel page and save. Until you do, the browser blocks the page from reading the answers.

## Good to know

- The free Render server sleeps after 15 quiet minutes and needs up to a minute to wake. The page
  shows a message and waits. A free uptime monitor that opens `/api/health/` every 5 minutes
  keeps it awake.
- `VITE_API_URL` is built into the page, so change it only together with a new deploy.
- Every push to `main` updates both.
