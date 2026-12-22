
from flask import (
    Flask, render_template, request, redirect,
    url_for, session, jsonify, flash
)

import sqlite3
import threading
import webbrowser
from datetime import datetime
from functools import wraps
from werkzeug.security import generate_password_hash, check_password_hash


# ==========================================
# FLASK APPLICATION
# ==========================================

app = Flask(__name__)

app.secret_key = "iot_energy_monitoring_secret_key_2026"

DATABASE = "energy_monitoring.db"


# ==========================================
# DATABASE CONNECTION
# ==========================================

def get_db_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


# ==========================================
# CREATE DATABASE TABLES
# ==========================================

def create_table():

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT,
            voltage REAL,
            current REAL,
            power REAL,
            energy REAL
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT,
            alert_type TEXT,
            message TEXT,
            status TEXT DEFAULT 'Active'
        )
    """)

    conn.commit()
    conn.close()

    print("Database tables are ready.")


# ==========================================
# LOGIN REQUIRED DECORATOR
# ==========================================

def login_required(function):

    @wraps(function)
    def wrapper(*args, **kwargs):

        if "user_id" not in session:
            return redirect(url_for("home"))

        return function(*args, **kwargs)

    return wrapper


# ==========================================
# HOME / LOGIN PAGE
# ==========================================

@app.route("/")
def home():

    if "user_id" in session:
        return redirect(url_for("dashboard"))

    return render_template("login.html")


# ==========================================
# REGISTER PAGE
# ==========================================

@app.route("/register", methods=["GET", "POST"])
def register():

    if request.method == "POST":

        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")

        if not username or not password:
            flash("Please enter username and password.")
            return redirect(url_for("register"))

        hashed_password = generate_password_hash(password)

        conn = get_db_connection()

        try:

            conn.execute("""
                INSERT INTO users (username, password)
                VALUES (?, ?)
            """, (username, hashed_password))

            conn.commit()

            flash("Registration successful. Please login.")

            return redirect(url_for("home"))

        except sqlite3.IntegrityError:

            flash("Username already exists.")

            return redirect(url_for("register"))

        finally:
            conn.close()


    return render_template("register.html")


# ==========================================
# LOGIN
# ==========================================

@app.route("/login", methods=["POST"])
def login():

    username = request.form.get("username", "").strip()
    password = request.form.get("password", "")

    conn = get_db_connection()

    user = conn.execute("""
        SELECT * FROM users
        WHERE username = ?
    """, (username,)).fetchone()

    conn.close()

    if user and check_password_hash(user["password"], password):

        session.clear()
        session["user_id"] = user["id"]
        session["username"] = user["username"]

        return redirect(url_for("dashboard"))

    flash("Invalid username or password.")

    return redirect(url_for("home"))


# ==========================================
# LOGOUT
# ==========================================

@app.route("/logout")
def logout():

    session.clear()

    return redirect(url_for("home"))


# ==========================================
# DASHBOARD
# ==========================================

@app.route("/dashboard")
@login_required
def dashboard():

    return render_template(
        "index.html",
        username=session.get("username")
    )


# ==========================================
# LIVE MONITORING PAGE
# ==========================================

@app.route("/live")
@login_required
def live_monitoring():

    return render_template("live.html")


# ==========================================
# GRAPHS PAGE
# ==========================================

@app.route("/graphs")
@login_required
def graphs():

    return render_template("graphs.html")


# ==========================================
# FAULT DETECTION PAGE
# Kept for compatibility
# ==========================================

@app.route("/fault")
@login_required
def fault_detection():

    return render_template("fault.html")


# ==========================================
# ALERTS PAGE
# ==========================================

@app.route("/alerts")
@login_required
def alerts_page():

    return render_template("alerts.html")


# ==========================================
# BILL CALCULATOR PAGE
# ==========================================

@app.route("/bill")
@login_required
def bill_calculator():

    return render_template("bill.html")


# ==========================================
# HISTORY PAGE
# ==========================================

@app.route("/history")
@login_required
def history_page():

    return render_template("history.html")


# ==========================================
# ENERGY READINGS API
# ==========================================

@app.route("/api/readings", methods=["GET", "POST"])
@login_required
def readings_api():

    conn = get_db_connection()

    if request.method == "GET":

        readings = conn.execute("""
            SELECT * FROM readings
            ORDER BY id DESC
            LIMIT 100
        """).fetchall()

        conn.close()

        return jsonify([dict(row) for row in readings])

    try:

        data = request.get_json(silent=True) or {}

        voltage = float(data.get("voltage"))
        current = float(data.get("current"))
        power = float(data.get("power"))
        energy = float(data.get("energy"))

        values = [voltage, current, power, energy]

        if not all(
            value >= 0 and value < float("inf")
            for value in values
        ):

            conn.close()

            return jsonify({
                "error": "Invalid reading values"
            }), 400

        timestamp = datetime.now().strftime(
            "%Y-%m-%d %H:%M:%S"
        )

        conn.execute("""
            INSERT INTO readings
            (timestamp, voltage, current, power, energy)
            VALUES (?, ?, ?, ?, ?)
        """, (timestamp, voltage, current, power, energy))

        conn.commit()
        conn.close()

        return jsonify({
            "message": "Reading saved successfully",
            "voltage": voltage,
            "current": current,
            "power": power,
            "energy": energy
        }), 201

    except (TypeError, ValueError):

        conn.close()

        return jsonify({
            "error": "Please provide valid numerical readings."
        }), 400

    except Exception as error:

        conn.close()

        print("Reading API error:", error)

        return jsonify({
            "error": "Unable to save reading."
        }), 500


# ==========================================
# DASHBOARD SUMMARY API - NEW
# ==========================================

@app.route("/api/dashboard-summary")
@login_required
def dashboard_summary():

    conn = get_db_connection()

    try:

        # Get latest energy reading
        latest_reading = conn.execute("""
            SELECT voltage, current, power, energy, timestamp
            FROM readings
            ORDER BY id DESC
            LIMIT 1
        """).fetchone()

        # Count total readings
        total_readings = conn.execute("""
            SELECT COUNT(*) AS total
            FROM readings
        """).fetchone()["total"]

        # Count active alerts
        active_alerts = conn.execute("""
            SELECT COUNT(*) AS total
            FROM alerts
            WHERE LOWER(status) = 'active'
        """).fetchone()["total"]

        conn.close()

        return jsonify({

            "connection_status": "Connected",

            "latest_reading": (
                dict(latest_reading)
                if latest_reading else None
            ),

            "total_readings": total_readings,

            "active_alerts": active_alerts

        })

    except Exception as error:

        conn.close()

        print("Dashboard summary error:", error)

        return jsonify({
            "connection_status": "Connection Error",
            "latest_reading": None,
            "total_readings": 0,
            "active_alerts": 0
        }), 500


# ==========================================
# ALERTS API
# ==========================================

@app.route("/api/alerts", methods=["GET", "POST"])
@login_required
def alerts_api():

    conn = get_db_connection()

    if request.method == "GET":

        alerts = conn.execute("""
            SELECT * FROM alerts
            ORDER BY id DESC
        """).fetchall()

        conn.close()

        return jsonify([dict(row) for row in alerts])

    try:

        data = request.get_json(silent=True) or {}

        alert_type = str(
            data.get("alert_type", "General Alert")
        ).strip()

        message = str(
            data.get("message", "An alert was detected.")
        ).strip()

        if not alert_type or not message:

            conn.close()

            return jsonify({
                "error": "Alert type and message are required."
            }), 400

        timestamp = datetime.now().strftime(
            "%Y-%m-%d %H:%M:%S"
        )

        cursor = conn.execute("""
            INSERT INTO alerts
            (timestamp, alert_type, message, status)
            VALUES (?, ?, ?, ?)
        """, (timestamp, alert_type, message, "Active"))

        alert_id = cursor.lastrowid

        conn.commit()
        conn.close()

        return jsonify({
            "message": "Alert created successfully",
            "id": alert_id
        }), 201

    except Exception as error:

        conn.close()

        print("Alert API error:", error)

        return jsonify({
            "error": "Unable to create alert."
        }), 500


# ==========================================
# RESOLVE ALERT API
# ==========================================

@app.route(
    "/api/alerts/<int:alert_id>/resolve",
    methods=["POST"]
)
@login_required
def resolve_alert(alert_id):

    conn = get_db_connection()

    cursor = conn.execute("""
        UPDATE alerts
        SET status = 'Resolved'
        WHERE id = ?
    """, (alert_id,))

    conn.commit()

    updated = cursor.rowcount

    conn.close()

    if updated == 0:

        return jsonify({
            "error": "Alert not found."
        }), 404

    return jsonify({
        "message": "Alert resolved successfully."
    })


# ==========================================
# AUTOMATIC BROWSER OPENING
# ==========================================

def open_dashboard():

    webbrowser.open_new_tab(
        "http://127.0.0.1:5000/"
    )


# ==========================================
# RUN FLASK APPLICATION
# ==========================================

if __name__ == "__main__":

    create_table()

    print("--------------------------------------")
    print("IoT Energy Monitoring System")
    print("Starting Flask Application...")
    print("--------------------------------------")

    threading.Timer(
        1.5,
        open_dashboard
    ).start()

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True,
        use_reloader=False
    )
