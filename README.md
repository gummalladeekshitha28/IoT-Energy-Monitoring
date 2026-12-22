# Intelligent IoT Energy Monitoring and Fault Detection System

## 1. Project Overview
The Intelligent IoT Energy Monitoring and Fault Detection System is a web-based application developed to monitor electricity consumption and identify abnormal voltage conditions. The current Phase-1 implementation uses simulated electrical readings and displays them through an interactive dashboard.

## 2. Objectives
- Monitor voltage, current, power and energy consumption.
- Display electrical readings through graphs.
- Detect abnormal voltage conditions.
- Generate and manage fault alerts.
- Calculate estimated electricity bills.
- Store previous readings in a database.
- Provide secure user registration and login.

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
1. User Registration and Login
2. Live Energy Monitoring
3. Energy Monitoring Graphs
4. Fault Detection
5. Alert Management
6. Electricity Bill Calculator
7. Energy Reading History

## 5. System Working
1. JavaScript generates simulated electrical readings.
2. The readings are sent to the Flask backend.
3. Power and energy values are calculated.
4. The application checks voltage values against predefined limits.
5. Abnormal voltage conditions generate fault alerts.
6. Readings and alerts are stored in the SQLite database.
7. The dashboard displays readings, graphs and alerts.
8. The bill calculator estimates electricity costs.

**Note:** The current implementation uses simulated readings. Physical IoT sensor integration is planned for Phase-2.

## 6. Project Structure
```text
IoT_Energy_Monitoring/
├── app.py
├── energy_monitoring.db
├── README.md
├── templates/
├── static/
└── venv/
```

## 7. How to Run the Project

### Step 1: Open the project folder in VS Code.

### Step 2: Activate the virtual environment
```powershell
.\venv\Scripts\Activate.ps1
```

### Step 3: Install Flask
```powershell
pip install flask
```

### Step 4: Run the application
```powershell
python app.py
```

### Step 5: Open the application
```text
http://127.0.0.1:5000/
```

## 8. Expected Output
- User login and registration pages.
- Live simulated electrical readings.
- Energy monitoring graphs.
- Fault detection and alert notifications.
- Electricity bill calculation.
- Previous energy reading history.

## 9. Future Enhancements
- Integration with physical IoT sensors.
- Real-time electrical data collection.
- Mobile application support.
- Daily and monthly consumption reports.
- Advanced energy usage analysis.

## 10. Conclusion
The Intelligent IoT Energy Monitoring and Fault Detection System provides a web-based solution for monitoring simulated electrical readings, visualizing energy consumption, detecting abnormal voltage conditions and estimating electricity bills. The software modules are implemented in Phase-1, with physical sensor integration planned for Phase-2.
