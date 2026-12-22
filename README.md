# Weather-Aware Truck Routing

Compares truck routes by the weather a driver will meet along the way.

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
