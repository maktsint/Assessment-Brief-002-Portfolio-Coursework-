from functools import wraps

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from models import Movie, Note, User

admin_bp = Blueprint("admin", __name__)

MIN_PASSWORD_LEN = 8


def admin_required(fn):
    @wraps(fn)
    @jwt_required()
    def decorated(*args, **kwargs):
        caller = User.query.get(int(get_jwt_identity()))
        if not caller or not caller.is_admin:
            return jsonify(error="Admin privileges required."), 403
        return fn(*args, **kwargs)

    return decorated


@admin_bp.get("/users")
@admin_required
def list_users():
    rows = (
        db.session.query(
            User,
            db.func.count(db.distinct(Movie.id)).label("movies_count"),
            db.func.count(db.distinct(Note.id)).label("notes_count"),
        )
        .outerjoin(Movie, Movie.user_id == User.id)
        .outerjoin(Note, Note.user_id == User.id)
        .group_by(User.id)
        .order_by(User.created_at.asc())
        .all()
    )
    return jsonify(
        users=[
            {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "is_admin": user.is_admin,
                "created_at": user.created_at.isoformat() if user.created_at else None,
                "movies_count": int(movies_count),
                "notes_count": int(notes_count),
            }
            for user, movies_count, notes_count in rows
        ]
    )


@admin_bp.patch("/users/<int:user_id>/password")
@admin_required
def reset_password(user_id):
    user = User.query.get(user_id)
    if not user:
        return jsonify(error="User not found."), 404

    payload = request.get_json(silent=True) or {}
    new_password = payload.get("password") or ""

    if len(new_password) < MIN_PASSWORD_LEN:
        return jsonify(error=f"Password must be at least {MIN_PASSWORD_LEN} characters."), 400

    user.set_password(new_password)
    db.session.commit()
    return jsonify(ok=True)


@admin_bp.delete("/users/<int:user_id>")
@admin_required
def delete_user(user_id):
    caller_id = int(get_jwt_identity())
    if caller_id == user_id:
        return jsonify(error="You cannot delete your own account from the admin panel."), 400

    user = User.query.get(user_id)
    if not user:
        return jsonify(error="User not found."), 404

    db.session.delete(user)
    db.session.commit()
    return "", 204
