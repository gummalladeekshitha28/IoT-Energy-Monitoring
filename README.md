# IoT Energy Monitoring System

## 1. Project Overview
The IoT Energy Monitoring System is a software-based application designed to monitor electricity consumption using simulated energy readings. It displays voltage, current, power, and energy consumption through an interactive web dashboard.

## 2. Objectives
- Monitor electricity parameters in real time.
- Display energy readings through graphs.
- Calculate estimated electricity bills.
- Store previous energy readings in a database.
- Provide a simple and user-friendly dashboard.

## 3. Technologies Used
- Python
- Flask
- HTML
- CSS
- JavaScript
- Chart.js
- SQLite
- Visual Studio Code

## 4. Main Modules
1. Live Energy Readings
2. Energy Monitoring Graphs
3. Electricity Bill Calculator
4. Energy Reading History

## 5. System Working
1. The application generates simulated voltage and current readings.
2. Power is calculated using voltage multiplied by current.
3. Energy consumption is calculated based on power and time.
4. The dashboard displays readings and graphs.
5. Readings are stored in the SQLite database.
6. The bill calculator estimates the electricity cost based on energy consumption and the entered rate.

## 6. Project Structure
```text
IoT_Energy_Monitoring/
│
├── app.py
├── energy_monitoring.db
├── README.md
│
├── templates/
│   └── index.html
│
├── static/
│   ├── style.css
│   └── script.js
│
└── venv/
```

## 7. How to Run the Project

### Step 1: Activate Virtual Environment
```powershell
.\venv\Scripts\Activate.ps1
```

### Step 2: Install Flask
```powershell
pip install flask
```

### Step 3: Run the Application
```powershell
python app.py
```

### Step 4: Open Dashboard
```text
http://127.0.0.1:5000/
```

## 8. Expected Output
- Live electricity readings.
- Four energy monitoring graphs.
- Estimated electricity bill.
- Previous energy readings stored in SQLite.

## 9. Future Enhancements
- Integration with physical IoT sensors.
- Mobile application support.
- Energy consumption alerts.
- Daily and monthly consumption reports.
- Advanced energy usage analysis.

## 10. Conclusion
The IoT Energy Monitoring System provides a simple way to monitor simulated electricity parameters, visualize energy consumption, calculate estimated bills, and maintain reading history using a web-based application.