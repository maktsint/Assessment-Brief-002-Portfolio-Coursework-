import time

from flask import Flask, jsonify
from sqlalchemy.exc import OperationalError

from config import Config
from extensions import db, jwt
from routes.admin_routes import admin_bp
from routes.auth_routes import auth_bp
from routes.movie_routes import movies_bp
from routes.notes_routes import notes_bp


def create_app(config_object=Config):
    app = Flask(__name__)
    app.config.from_object(config_object)

    db.init_app(app)
    jwt.init_app(app)

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(movies_bp, url_prefix="/api/movies")
    app.register_blueprint(notes_bp, url_prefix="/api/notes")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")

    @app.get("/api/health")
    def health():
        return jsonify(status="ok")

    @app.errorhandler(404)
    def _not_found(_err):
        return jsonify(error="Resource not found."), 404

    @app.errorhandler(405)
    def _method_not_allowed(_err):
        return jsonify(error="Method not allowed."), 405

    @app.errorhandler(500)
    def _server_error(_err):
        return jsonify(error="Internal server error."), 500

    @jwt.unauthorized_loader
    def _missing_token(_msg):
        return jsonify(error="Authentication required."), 401

    @jwt.invalid_token_loader
    def _invalid_token(_msg):
        return jsonify(error="Invalid authentication token."), 401

    @jwt.expired_token_loader
    def _expired_token(_hdr, _payload):
        return jsonify(error="Session expired. Please sign in again."), 401

    _initialize_database(app)
    return app


def _initialize_database(app, attempts=12, delay_seconds=3):
    with app.app_context():
        for attempt in range(1, attempts + 1):
            try:
                db.create_all()
                return
            except OperationalError:
                if attempt == attempts:
                    raise
                time.sleep(delay_seconds)


app = create_app()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
