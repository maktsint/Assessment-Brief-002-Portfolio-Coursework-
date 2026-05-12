from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from sqlalchemy.exc import IntegrityError

from extensions import db
from models import Movie
from services.omdb_service import OMDBError, fetch_by_imdb_id, search_titles

movies_bp = Blueprint("movies", __name__)


def _current_user_id():
    return int(get_jwt_identity())


def _owned_movie_or_404(movie_id):
    return Movie.query.filter_by(id=movie_id, user_id=_current_user_id()).first()


@movies_bp.get("/search")
@jwt_required()
def search():
    query = (request.args.get("q") or "").strip()
    if not query:
        return jsonify(error="Query parameter 'q' is required."), 400
    try:
        return jsonify(results=search_titles(query))
    except OMDBError as exc:
        return jsonify(error=str(exc)), 502


@movies_bp.get("")
@jwt_required()
def list_movies():
    items = (
        Movie.query.filter_by(user_id=_current_user_id())
        .order_by(Movie.created_at.desc())
        .all()
    )
    return jsonify(movies=[m.to_dict() for m in items])


@movies_bp.post("")
@jwt_required()
def add_movie():
    payload = request.get_json(silent=True) or {}
    imdb_id = (payload.get("imdb_id") or "").strip() or None
    title = (payload.get("title") or "").strip()

    if imdb_id and not title:
        try:
            details = fetch_by_imdb_id(imdb_id)
        except OMDBError as exc:
            return jsonify(error=str(exc)), 502
        title = details["title"]
        payload = {**details, **payload}

    if not title:
        return jsonify(error="A movie title is required."), 400

    try:
        rating = _parse_rating(payload.get("rating"))
    except ValueError:
        return jsonify(error="Rating must be an integer between 1 and 10."), 400

    movie = Movie(
        user_id=_current_user_id(),
        imdb_id=imdb_id,
        title=title,
        year=payload.get("year"),
        media_type=payload.get("media_type"),
        poster_url=payload.get("poster_url"),
        plot=payload.get("plot"),
        rating=rating,
        review=(payload.get("review") or None),
        watched=bool(payload.get("watched", False)),
    )
    db.session.add(movie)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify(error="This title is already in your watchlist."), 409
    return jsonify(movie=movie.to_dict()), 201


@movies_bp.put("/<int:movie_id>")
@jwt_required()
def update_movie(movie_id):
    movie = _owned_movie_or_404(movie_id)
    if not movie:
        return jsonify(error="Movie not found."), 404

    payload = request.get_json(silent=True) or {}

    if "rating" in payload:
        try:
            movie.rating = _parse_rating(payload["rating"])
        except ValueError:
            return jsonify(error="Rating must be an integer between 1 and 10."), 400

    if "review" in payload:
        movie.review = (payload["review"] or "").strip() or None

    if "watched" in payload:
        movie.watched = bool(payload["watched"])

    db.session.commit()
    return jsonify(movie=movie.to_dict())


@movies_bp.delete("/<int:movie_id>")
@jwt_required()
def delete_movie(movie_id):
    movie = _owned_movie_or_404(movie_id)
    if not movie:
        return jsonify(error="Movie not found."), 404
    db.session.delete(movie)
    db.session.commit()
    return "", 204


def _parse_rating(value):
    if value in (None, ""):
        return None
    try:
        rating = int(value)
    except (TypeError, ValueError):
        raise ValueError("rating must be an integer")
    if not 1 <= rating <= 10:
        raise ValueError("rating out of range")
    return rating
