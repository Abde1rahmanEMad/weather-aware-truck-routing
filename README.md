# Weather-Aware Truck Routing

[![checks](https://github.com/Abde1rahmanEMad/weather-aware-truck-routing/actions/workflows/checks.yml/badge.svg)](https://github.com/Abde1rahmanEMad/weather-aware-truck-routing/actions/workflows/checks.yml)

Compares truck routes by the weather a driver will meet along the way.

- Up to three routes, ranked by risk, with the reason in one sentence
- Every route drawn as a strip: drag along it to see the weather at each checkpoint
- A 48-hour weather heatmap, with the truck moving along the route
- The best time to leave in the next 24 hours
- A made-up storm, clearly labelled, for demos on calm days

Limits: routes are for cars, not trucks (no bridge heights or weight limits), and wind means
sustained wind, not gusts.

## Start everything (Windows)

Double-click `start.bat`. It installs what is missing, starts the backend in its own window and
opens the page. To start the two parts by hand, use the steps below.

## Run the backend

```
cd backend
python -m venv .venv
.venv\Scripts\activate        # Mac or Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
python manage.py runserver
```

Run the tests with `pytest`. Settings are listed in `backend/.env.example`.

## Run the web page

Keep the backend running, then in a second terminal:

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Run the tests with `npm test`.

## Put it online

Follow [docs/deploy.md](docs/deploy.md).
