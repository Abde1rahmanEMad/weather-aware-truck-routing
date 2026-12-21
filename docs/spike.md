# API spike (December 2026)

| Question | Answer |
| --- | --- |
| Open-Meteo batch | 40 locations in one call works, about 0.9 s. The reply is a list in request order. |
| Units | `wind_speed_unit=mph` and `precipitation_unit=inch` cover wind, rain, showers **and** snowfall. |
| Hour index | With `timezone=UTC`, `hourly.time[0]` is 00:00 UTC on the first day. |
| Rain | `rain` and `showers` are separate, so we add them. |
| OSRM units | Metres and seconds. Coordinates are `[lon, lat]`. |
| OSRM route count | Dallas–Denver 2, Chicago–St. Louis 2, Seattle–Portland 1. The UI must handle 1 to 3. |
| Mapbox | Not tested yet: needs a token. |
