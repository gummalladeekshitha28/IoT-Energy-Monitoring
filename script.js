
// ==========================================
// IoT ENERGY MONITORING SYSTEM
// Live Readings + Graphs + Bill + History
// Automatic Fault Detection + Alert Popup
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    // --------------------------------------
    // 1. GET HTML ELEMENTS
    // --------------------------------------

    const voltageElement = document.getElementById("voltage");
    const currentElement = document.getElementById("current");
    const powerElement = document.getElementById("power");
    const energyElement = document.getElementById("energy");

    const faultPopup = document.getElementById("faultPopup");
    const faultTitle = document.getElementById("faultTitle");
    const faultPopupMessage = document.getElementById("faultPopupMessage");
    const closeFaultAlert = document.getElementById("closeFaultAlert");
    const testFaultButton = document.getElementById("testFaultButton");

    const historyTable = document.getElementById("historyTable");

    const unitRateInput = document.getElementById("unitRate");
    const billEnergyInput = document.getElementById("billEnergy");
    const estimatedBillElement = document.getElementById("estimatedBill");

    // --------------------------------------
    // 2. VARIABLES
    // --------------------------------------

    let totalEnergy = 0;
    let lastUpdateTime = Date.now();

    let testFaultStep = 0;
    let testFaultActive = false;

    let lastFaultKey = "";
    let alertDismissed = false;

    let voltageChart = null;
    let currentChart = null;
    let powerChart = null;
    let energyChart = null;

    const chartLabels = [];
    const voltageData = [];
    const currentData = [];
    const powerData = [];
    const energyData = [];

    // --------------------------------------
    // 3. DASHBOARD NAVIGATION
    // --------------------------------------

    const homeView = document.getElementById("homeView");
    const contentViews = document.querySelectorAll(".content-view");
    const menuCards = document.querySelectorAll(".menu-card");
    const backButtons = document.querySelectorAll(".back-button");

    function showView(viewId) {

        if (homeView) {
            homeView.style.display = "none";
        }

        contentViews.forEach(view => {
            view.style.display = "none";
        });

        const selectedView = document.getElementById(viewId);

        if (selectedView) {
            selectedView.style.display = "block";
        }
    }

    function showHome() {

        if (homeView) {
            homeView.style.display = "block";
        }

        contentViews.forEach(view => {
            view.style.display = "none";
        });
    }

    menuCards.forEach(card => {

        card.addEventListener("click", () => {

            const viewId = card.getAttribute("data-target");

            if (viewId) {
                showView(viewId);
            }

        });

    });

    backButtons.forEach(button => {
        button.addEventListener("click", showHome);
    });

    // --------------------------------------
    // 4. CREATE GRAPHS
    // --------------------------------------

    if (typeof Chart !== "undefined") {

        const chartOptions = {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        };

        const voltageCanvas = document.getElementById("voltageChart");
        const currentCanvas = document.getElementById("currentChart");
        const powerCanvas = document.getElementById("powerChart");
        const energyCanvas = document.getElementById("energyChart");

        if (voltageCanvas) {
            voltageChart = new Chart(voltageCanvas, {
                type: "line",
                data: {
                    labels: chartLabels,
                    datasets: [{
                        label: "Voltage (V)",
                        data: voltageData,
                        borderWidth: 2,
                        tension: 0.3
                    }]
                },
                options: chartOptions
            });
        }

        if (currentCanvas) {
            currentChart = new Chart(currentCanvas, {
                type: "line",
                data: {
                    labels: chartLabels,
                    datasets: [{
                        label: "Current (A)",
                        data: currentData,
                        borderWidth: 2,
                        tension: 0.3
                    }]
                },
                options: chartOptions
            });
        }

        if (powerCanvas) {
            powerChart = new Chart(powerCanvas, {
                type: "line",
                data: {
                    labels: chartLabels,
                    datasets: [{
                        label: "Power (W)",
                        data: powerData,
                        borderWidth: 2,
                        tension: 0.3
                    }]
                },
                options: chartOptions
            });
        }

        if (energyCanvas) {
            energyChart = new Chart(energyCanvas, {
                type: "line",
                data: {
                    labels: chartLabels,
                    datasets: [{
                        label: "Energy (kWh)",
                        data: energyData,
                        borderWidth: 2,
                        tension: 0.3
                    }]
                },
                options: chartOptions
            });
        }

    } else {
        console.error("Chart.js is not loaded.");
    }

    // --------------------------------------
    // 5. FAULT ALERT POPUP
    // --------------------------------------

    function showFaultAlert(title, message, type = "danger") {

        if (!faultPopup) return;

        faultTitle.textContent = title;
        faultPopupMessage.textContent = message;

        faultPopup.className = "fault-popup " + type;
        faultPopup.hidden = false;

        alertDismissed = false;
    }

    function hideFaultAlert() {

        if (faultPopup) {
            faultPopup.hidden = true;
        }

    }

    if (closeFaultAlert) {
        closeFaultAlert.addEventListener("click", () => {
            hideFaultAlert();
            alertDismissed = true;
        });
    }

    // --------------------------------------
    // 6. AUTOMATIC FAULT DETECTION
    // --------------------------------------

    function checkFaults(voltage, current) {

        const faults = [];

        if (voltage > 240) {
            faults.push("Overvoltage");
        }

        if (voltage < 210) {
            faults.push("Undervoltage");
        }

        if (current > 6.5) {
            faults.push("Overcurrent");
        }

        if (faults.length > 0) {

            const faultKey = faults.join(", ");

            if (faultKey !== lastFaultKey) {

                showFaultAlert(
                    "FAULT DETECTED",
                    faults.join(" and ") +
                    " detected! Voltage: " +
                    voltage.toFixed(2) +
                    " V, Current: " +
                    current.toFixed(2) +
                    " A",
                    "danger"
                );

            } else if (!alertDismissed && faultPopup && faultPopup.hidden) {

                showFaultAlert(
                    "FAULT DETECTED",
                    faults.join(" and ") +
                    " detected! Voltage: " +
                    voltage.toFixed(2) +
                    " V, Current: " +
                    current.toFixed(2) +
                    " A",
                    "danger"
                );

            }

            lastFaultKey = faultKey;

        } else {

            if (lastFaultKey !== "") {

                showFaultAlert(
                    "SYSTEM NORMAL",
                    "All readings have returned to the normal range.",
                    "normal"
                );

            }

            lastFaultKey = "";
        }

    }

    // --------------------------------------
    // 7. TEST FAULT BUTTON
    // --------------------------------------

    if (testFaultButton) {

        testFaultButton.addEventListener("click", () => {

            testFaultStep++;

            if (testFaultStep === 1) {

                testFaultActive = true;

                testFaultButton.textContent =
                    "Test Next Fault (Undervoltage)";

            } else if (testFaultStep === 2) {

                testFaultButton.textContent =
                    "Test Next Fault (Overcurrent)";

            } else if (testFaultStep === 3) {

                testFaultButton.textContent =
                    "Stop Fault Test";

            } else {

                testFaultStep = 0;
                testFaultActive = false;

                testFaultButton.textContent = "⚠️ Test Fault";

            }

            updateDashboard();

        });

    }

    function getTestReadings() {

        if (testFaultStep === 1) {
            return { voltage: 250, current: 3 };
        }

        if (testFaultStep === 2) {
            return { voltage: 190, current: 3 };
        }

        if (testFaultStep === 3) {
            return { voltage: 230, current: 8 };
        }

        return null;
    }

    // --------------------------------------
    // 8. UPDATE DASHBOARD READINGS
    // --------------------------------------

    async function updateDashboard() {

        let voltage;
        let current;

        if (testFaultActive) {

            const testReadings = getTestReadings();

            voltage = testReadings.voltage;
            current = testReadings.current;

        } else {

            voltage = 210 + Math.random() * 30;
            current = 1.5 + Math.random() * 5;

        }

        const power = voltage * current;

        const now = Date.now();
        const elapsedHours = (now - lastUpdateTime) / 3600000;

        lastUpdateTime = now;

        totalEnergy += (power * elapsedHours) / 1000;

        // Update dashboard values

        if (voltageElement) {
            voltageElement.textContent = voltage.toFixed(2);
        }

        if (currentElement) {
            currentElement.textContent = current.toFixed(2);
        }

        if (powerElement) {
            powerElement.textContent = power.toFixed(2);
        }

        if (energyElement) {
            energyElement.textContent = totalEnergy.toFixed(4);
        }

        // Check faults

        checkFaults(voltage, current);

        // Update graphs

        const timeLabel = new Date().toLocaleTimeString();

        chartLabels.push(timeLabel);
        voltageData.push(voltage);
        currentData.push(current);
        powerData.push(power);
        energyData.push(totalEnergy);

        if (chartLabels.length > 10) {
            chartLabels.shift();
            voltageData.shift();
            currentData.shift();
            powerData.shift();
            energyData.shift();
        }

        [voltageChart, currentChart, powerChart, energyChart]
            .forEach(chart => {
                if (chart) {
                    chart.update();
                }
            });

        // Save reading to Flask and SQLite

        try {

            const response = await fetch("/api/readings", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    voltage: voltage,
                    current: current,
                    power: power,
                    energy: totalEnergy
                })
            });

            if (!response.ok) {
                console.error("Unable to save reading.");
            }

        } catch (error) {
            console.error("Error saving readings:", error);
        }

    }

    // --------------------------------------
    // 9. LOAD ENERGY READING HISTORY
    // --------------------------------------

    async function loadHistory() {

        if (!historyTable) return;

        try {

            const response = await fetch("/api/readings");

            if (!response.ok) {
                throw new Error("History request failed.");
            }

            const readings = await response.json();

            historyTable.innerHTML = "";

            readings.forEach(reading => {

                const row = document.createElement("tr");

                const values = [
                    reading.timestamp,
                    Number(reading.voltage).toFixed(2),
                    Number(reading.current).toFixed(2),
                    Number(reading.power).toFixed(2),
                    Number(reading.energy).toFixed(4)
                ];

                values.forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);
                });

                historyTable.appendChild(row);

            });

        } catch (error) {

            console.error("Error loading history:", error);

        }

    }

    // --------------------------------------
    // 10. ELECTRICITY BILL CALCULATOR
    // --------------------------------------

    function calculateBill() {

        if (!unitRateInput || !billEnergyInput ||
            !estimatedBillElement) return;

        const unitRate = Number(unitRateInput.value);
        const units = Number(billEnergyInput.value);

        if (unitRate < 0 || units < 0 ||
            !Number.isFinite(unitRate) ||
            !Number.isFinite(units)) {

            estimatedBillElement.textContent =
                "Please enter valid values";

            return;
        }

        const bill = unitRate * units;

        estimatedBillElement.textContent =
            "₹ " + bill.toFixed(2);

    }

    if (unitRateInput && billEnergyInput) {

        unitRateInput.addEventListener("input", calculateBill);
        billEnergyInput.addEventListener("input", calculateBill);

    }

    // --------------------------------------
    // 11. START SYSTEM
    // --------------------------------------

    loadHistory();

    updateDashboard();

    setInterval(updateDashboard, 3000);

    // Refresh history every 10 seconds

    setInterval(loadHistory, 10000);

});
