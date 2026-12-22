# Weather-Aware Truck Routing

Compares truck routes by the weather a driver will meet along the way.

## Run the backend

```
cd backend
python -m venv .venv
.venv\Scripts\activate        # Mac or Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
python manage.py runserver
```

Run the tests with `pytest`. Settings are listed in `backend/.env.example`.
