import requests
from flask import current_app


class OMDBError(Exception):
    pass


def _request(params):
    api_key = current_app.config.get("OMDB_API_KEY")
    if not api_key:
        raise OMDBError("OMDB_API_KEY is not configured on the server.")

    try:
        response = requests.get(
            current_app.config["OMDB_BASE_URL"],
            params={**params, "apikey": api_key},
            timeout=8,
        )
        response.raise_for_status()
    except requests.RequestException as exc:
        raise OMDBError(f"OMDb request failed: {exc}") from exc

    data = response.json()
    if data.get("Response") == "False":
        raise OMDBError(data.get("Error", "Unknown OMDb error"))
    return data


def _coerce_poster(value):
    return value if value and value != "N/A" else None


def search_titles(query, page=1):
    data = _request({"s": query, "page": page})
    return [
        {
            "imdb_id": item.get("imdbID"),
            "title": item.get("Title"),
            "year": item.get("Year"),
            "media_type": item.get("Type"),
            "poster_url": _coerce_poster(item.get("Poster")),
        }
        for item in data.get("Search", [])
    ]


def fetch_by_imdb_id(imdb_id):
    data = _request({"i": imdb_id, "plot": "short"})
    return {
        "imdb_id": data.get("imdbID"),
        "title": data.get("Title"),
        "year": data.get("Year"),
        "media_type": data.get("Type"),
        "poster_url": _coerce_poster(data.get("Poster")),
        "plot": data.get("Plot"),
    }
