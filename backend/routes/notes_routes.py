from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from models import Note

notes_bp = Blueprint("notes", __name__)

MAX_TITLE_LEN = 200
MAX_RELATED_LEN = 255


def _current_user_id():
    return int(get_jwt_identity())


def _owned_note(note_id):
    return Note.query.filter_by(id=note_id, user_id=_current_user_id()).first()


@notes_bp.get("")
@jwt_required()
def list_notes():
    items = (
        Note.query.filter_by(user_id=_current_user_id())
        .order_by(Note.updated_at.desc())
        .all()
    )
    return jsonify(notes=[n.to_dict() for n in items])


@notes_bp.post("")
@jwt_required()
def create_note():
    payload = request.get_json(silent=True) or {}
    title = (payload.get("title") or "").strip()
    body = (payload.get("body") or "").strip()
    related = (payload.get("related_movie_title") or "").strip() or None

    if not title:
        return jsonify(error="A title is required."), 400
    if len(title) > MAX_TITLE_LEN:
        return jsonify(error=f"Title must be at most {MAX_TITLE_LEN} characters."), 400
    if not body:
        return jsonify(error="Note content cannot be empty."), 400
    if related and len(related) > MAX_RELATED_LEN:
        return jsonify(error=f"Related movie title must be at most {MAX_RELATED_LEN} characters."), 400

    note = Note(
        user_id=_current_user_id(),
        title=title,
        body=body,
        related_movie_title=related,
    )
    db.session.add(note)
    db.session.commit()
    return jsonify(note=note.to_dict()), 201


@notes_bp.put("/<int:note_id>")
@jwt_required()
def update_note(note_id):
    note = _owned_note(note_id)
    if not note:
        return jsonify(error="Note not found."), 404

    payload = request.get_json(silent=True) or {}

    if "title" in payload:
        title = (payload["title"] or "").strip()
        if not title:
            return jsonify(error="Title cannot be empty."), 400
        if len(title) > MAX_TITLE_LEN:
            return jsonify(error=f"Title must be at most {MAX_TITLE_LEN} characters."), 400
        note.title = title

    if "body" in payload:
        body = (payload["body"] or "").strip()
        if not body:
            return jsonify(error="Note content cannot be empty."), 400
        note.body = body

    if "related_movie_title" in payload:
        related = (payload["related_movie_title"] or "").strip() or None
        if related and len(related) > MAX_RELATED_LEN:
            return jsonify(error=f"Related movie title must be at most {MAX_RELATED_LEN} characters."), 400
        note.related_movie_title = related

    db.session.commit()
    return jsonify(note=note.to_dict())


@notes_bp.delete("/<int:note_id>")
@jwt_required()
def delete_note(note_id):
    note = _owned_note(note_id)
    if not note:
        return jsonify(error="Note not found."), 404
    db.session.delete(note)
    db.session.commit()
    return "", 204
