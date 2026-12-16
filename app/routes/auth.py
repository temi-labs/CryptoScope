import re
from flask import Blueprint, render_template, request, redirect, url_for, flash
from flask_login import login_user, logout_user, login_required
from urllib.parse import urlparse
from sqlalchemy import func

from app.database import db
from app.models import User

auth = Blueprint("auth", __name__)

@auth.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        if not username or not email or not password:
            flash("All fields are required.", "error")
            return redirect(url_for("auth.register"))

        if len(username) > 80:
            flash("Username must not exceed 80 characters.", "error")
            return redirect(url_for("auth.register"))

        if (
            len(email) > 120
            or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email)
        ):
            flash("Please enter a valid email address.", "error")
            return redirect(url_for("auth.register"))

        if len(password) < 8:
            flash("Password must be at least 8 characters.", "error")
            return redirect(url_for("auth.register"))

        existing_user = User.query.filter(
            (func.lower(User.username) == username.lower()) |
            (User.email == email)
        ).first()

        if existing_user:
            flash("Username or email is already registered.", "error")
            return redirect(url_for("auth.register"))

        user = User(
            username=username,
            email=email
        )

        user.set_password(password)

        try:
            db.session.add(user)
            db.session.commit()

            flash("Account created successfully. You can now log in.", "success")
            return redirect(url_for("auth.login"))

        except Exception:
            db.session.rollback()
            flash("Something went wrong. Please try again.", "error")
            return redirect(url_for("auth.register"))

    return render_template("register.html")

@auth.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        identifier = request.form.get("identifier", "").strip()
        password = request.form.get("password", "")

        if not identifier or not password:
            flash("Please enter your username/email and password.", "error")
            return redirect(url_for("auth.login"))

        user = User.query.filter(
            (func.lower(User.username) == identifier.lower()) |
            (User.email == identifier.lower())
        ).first()

        if user and user.check_password(password):
            login_user(user)

            next_page = request.args.get("next")

            if next_page:
                parsed_url = urlparse(next_page)

                if (
                    parsed_url.path.startswith("/")
                    and not parsed_url.path.startswith("//")
                    and not parsed_url.netloc
                    and not parsed_url.scheme
                    and "\\" not in next_page
                ):
                    return redirect(next_page)

            return redirect(url_for("pages.dashboard"))

        flash("Invalid username/email or password.", "error")
        return redirect(url_for("auth.login"))

    return render_template("login.html")

@auth.route("/logout", methods=["POST"])
@login_required
def logout():
    logout_user()
    flash("You have been logged out successfully.", "success")
    return redirect(url_for("auth.login"))