
from flask import Flask, render_template, request, jsonify
import sqlite3
import os
import webbrowser
import threading
import math
from datetime import datetime

# ==========================================
# 1. FLASK APPLICATION
# ==========================================

app = Flask(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE = os.path.join(BASE_DIR, "energy_monitoring.db")


# ==========================================
# 2. DATABASE CONNECTION
# ==========================================

def get_db_connection():

    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row

    return connection


# ==========================================
# 3. CREATE DATABASE TABLE
# ==========================================

def create_table():

    connection = get_db_connection()

    connection.execute("""
        CREATE TABLE IF NOT EXISTS readings (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            timestamp TEXT NOT NULL,

            voltage REAL NOT NULL,

            current REAL NOT NULL,

            power REAL NOT NULL,

            energy REAL NOT NULL

        )
    """)

    connection.commit()
    connection.close()


# ==========================================
# 4. HOME PAGE
# ==========================================

@app.route("/")
def home():

    return render_template("index.html")


# ==========================================
# 5. SAVE ENERGY READINGS
# ==========================================

@app.route("/api/readings", methods=["POST"])
def save_reading():

    try:

        data = request.get_json(silent=True)

        if not data:

            return jsonify({
                "success": False,
                "message": "No reading data received"
            }), 400

        voltage = float(data["voltage"])
        current = float(data["current"])
        power = float(data["power"])
        energy = float(data["energy"])

        values = [voltage, current, power, energy]

        # Validate readings
        if not all(
            math.isfinite(value) and value >= 0
            for value in values
        ):

            return jsonify({
                "success": False,
                "message": "Invalid reading values"
            }), 400

        timestamp = datetime.now().strftime(
            "%Y-%m-%d %H:%M:%S"
        )

        connection = get_db_connection()

        connection.execute("""
            INSERT INTO readings
            (timestamp, voltage, current, power, energy)

            VALUES (?, ?, ?, ?, ?)

        """, (
            timestamp,
            voltage,
            current,
            power,
            energy
        ))

        connection.commit()
        connection.close()

        return jsonify({
            "success": True,
            "message": "Energy reading saved successfully"
        }), 201

    except (KeyError, TypeError, ValueError):

        return jsonify({
            "success": False,
            "message": "Invalid or missing reading values"
        }), 400

    except Exception:

        app.logger.exception(
            "Error saving energy reading"
        )

        return jsonify({
            "success": False,
            "message": "Unable to save energy reading"
        }), 500


# ==========================================
# 6. GET ENERGY READING HISTORY
# ==========================================

@app.route("/api/readings", methods=["GET"])
def get_readings():

    try:

        connection = get_db_connection()

        readings = connection.execute("""
            SELECT
                timestamp,
                voltage,
                current,
                power,
                energy

            FROM readings

            ORDER BY id DESC

            LIMIT 100

        """).fetchall()

        connection.close()

        return jsonify([
            dict(reading) for reading in readings
        ])

    except Exception:

        app.logger.exception(
            "Error loading reading history"
        )

        return jsonify({
            "success": False,
            "message": "Unable to load reading history"
        }), 500


# ==========================================
# 7. AUTOMATIC BROWSER OPENING
# ==========================================

def open_dashboard():

    url = "http://127.0.0.1:5000/"

    webbrowser.open_new_tab(url)


# ==========================================
# 8. RUN APPLICATION
# ==========================================

if __name__ == "__main__":

    # Create database table
    create_table()

    print("\n====================================")
    print("  IoT ENERGY MONITORING SYSTEM")
    print("====================================")
    print("Database connected successfully!")
    print("Flask server starting...")
    print("Opening dashboard automatically...")
    print("====================================\n")

    # Open browser automatically
    threading.Timer(
        1.5,
        open_dashboard
    ).start()

    # Start Flask server
    app.run(
        debug=True,
        host="127.0.0.1",
        port=5000,
        use_reloader=False
    )
