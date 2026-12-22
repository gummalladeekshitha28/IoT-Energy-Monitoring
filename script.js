
// ==========================================
// IoT ENERGY MONITORING SYSTEM
// COMPLETE UPDATED JAVASCRIPT
// ALERT COUNTERS + ALERT MANAGEMENT
// DUPLICATE ALERT PREVENTION
// BACKGROUND AUTOMATIC MONITORING
// ==========================================

let simulatedEnergy = 0;
let energyCharts = {};

let lastVoltageStatus =
    sessionStorage.getItem("lastVoltageStatus") || null;

let monitoringInterval = null;
let isReadingInProgress = false;
let isAlertsLoading = false;

// ==========================================
// COMMON FUNCTIONS
// ==========================================

function getElement(id) {
    return document.getElementById(id);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[character];
    });
}

function formatNumber(value, decimals = 2) {
    const number = Number(value);
    return Number.isFinite(number) ? number.toFixed(decimals) : "0.00";
}

// ==========================================
// 1. AUTOMATIC VOLTAGE FAULT DETECTION
// ==========================================

function getVoltageStatus(voltage) {

    if (voltage < 50) {
        return {
            type: "Undervoltage",
            message: `Undervoltage detected! Voltage is ${voltage.toFixed(2)} V.`
        };
    }

    if (voltage > 150) {
        return {
            type: "Overvoltage",
            message: `Overvoltage detected! Voltage is ${voltage.toFixed(2)} V.`
        };
    }

    return {
        type: "Normal",
        message: `Voltage is normal: ${voltage.toFixed(2)} V.`
    };
}

// ==========================================
// POPUP NOTIFICATION
// ==========================================

function showVoltagePopup(type, message) {

    let popup = getElement("automaticVoltagePopup");

    if (!popup) {
        popup = document.createElement("div");
        popup.id = "automaticVoltagePopup";

        popup.style.cssText = `
            position: fixed;
            top: 25px;
            right: 25px;
            z-index: 99999;
            max-width: 350px;
            padding: 18px;
            border-radius: 10px;
            color: white;
            font-family: Arial, sans-serif;
            box-shadow: 0 4px 15px rgba(0,0,0,0.25);
            display: none;
        `;

        document.body.appendChild(popup);
    }

    let background = "#198754";

    if (type === "Overvoltage") {
        background = "#dc3545";
    } else if (type === "Undervoltage") {
        background = "#fd7e14";
    }

    popup.style.background = background;

    popup.innerHTML = `
        <strong>${escapeHTML(type)}</strong>
        <p style="margin:8px 0 0;">
            ${escapeHTML(message)}
        </p>
    `;

    popup.style.display = "block";

    clearTimeout(popup.hideTimer);

    popup.hideTimer = setTimeout(() => {
        popup.style.display = "none";
    }, 5000);
}

// ==========================================
// SAVE AUTOMATIC ALERT
// PREVENT DUPLICATE ACTIVE ALERTS
// ==========================================

async function saveVoltageAlert(status) {

    try {

        const alertsResponse = await fetch(
            "/api/alerts",
            { cache: "no-store" }
        );

        if (!alertsResponse.ok) {
            throw new Error("Unable to check existing alerts");
        }

        const alerts = await alertsResponse.json();

        const duplicateAlert = Array.isArray(alerts) && alerts.some(alert =>
            String(alert.alert_type).toLowerCase() ===
                status.type.toLowerCase() &&
            String(alert.status).toLowerCase() === "active"
        );

        if (duplicateAlert) {
            console.log(
                status.type + " alert is already active. Duplicate skipped."
            );
            return;
        }

        const response = await fetch("/api/alerts", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                alert_type: status.type,
                message: status.message,
                status: "Active"
            })
        });

        if (!response.ok) {
            throw new Error("Unable to save voltage alert");
        }

        if (typeof window.loadAlerts === "function") {
            window.loadAlerts();
        }

    } catch (error) {
        console.error("Voltage alert error:", error);
    }
}

// ==========================================
// CHECK VOLTAGE CONDITION
// ==========================================

async function checkVoltageCondition(voltage) {

    const status = getVoltageStatus(voltage);

    if (status.type !== lastVoltageStatus) {

        lastVoltageStatus = status.type;

        sessionStorage.setItem("lastVoltageStatus", status.type);

        showVoltagePopup(status.type, status.message);

        if (status.type !== "Normal") {
            await saveVoltageAlert(status);
        }
    }
}

// ==========================================
// 2. GENERATE AND SAVE SIMULATED READINGS
// ==========================================

async function loadLiveReadings() {

    if (isReadingInProgress) {
        return;
    }

    isReadingInProgress = true;

    const voltageElement = getElement("voltage");
    const currentElement = getElement("current");
    const powerElement = getElement("power");
    const energyElement = getElement("energy");
    const statusElement = getElement("connectionStatus");

    try {

        const voltage = Math.floor(Math.random() * 171) + 30;

        const current = 1 + Math.random() * 3;
        const power = voltage * current;

        simulatedEnergy += (power * 3) / 3600000;

        const readings = {
            voltage: Number(voltage.toFixed(2)),
            current: Number(current.toFixed(2)),
            power: Number(power.toFixed(2)),
            energy: Number(simulatedEnergy.toFixed(6))
        };

        const response = await fetch("/api/readings", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(readings)
        });

        if (!response.ok) {
            throw new Error("Unable to save readings");
        }

        await checkVoltageCondition(readings.voltage);

        if (voltageElement) {
            voltageElement.textContent = formatNumber(readings.voltage);
        }

        if (currentElement) {
            currentElement.textContent = formatNumber(readings.current);
        }

        if (powerElement) {
            powerElement.textContent = formatNumber(readings.power);
        }

        if (energyElement) {
            energyElement.textContent = formatNumber(readings.energy, 6);
        }

        if (statusElement) {
            statusElement.textContent = "Connected";
            statusElement.style.color = "green";
        }

    } catch (error) {

        console.error("Reading generation error:", error);

        if (statusElement) {
            statusElement.textContent = "Connection Error";
            statusElement.style.color = "red";
        }

    } finally {

        isReadingInProgress = false;
    }
}

// ==========================================
// 3. BACKGROUND AUTOMATIC MONITORING
// ==========================================

function startBackgroundMonitoring() {

    if (monitoringInterval !== null) {
        return;
    }

    loadLiveReadings();

    monitoringInterval = setInterval(loadLiveReadings, 3000);
}

startBackgroundMonitoring();

// ==========================================
// 4. ENERGY GRAPHS
// ==========================================

const isGraphsPage =
    getElement("voltageChart") ||
    getElement("currentChart") ||
    getElement("powerChart") ||
    getElement("energyChart");

async function loadGraphs() {

    const chartSettings = [
        {
            id: "voltageChart",
            label: "Voltage (V)",
            field: "voltage",
            decimals: 1
        },
        {
            id: "currentChart",
            label: "Current (A)",
            field: "current",
            decimals: 2
        },
        {
            id: "powerChart",
            label: "Power (W)",
            field: "power",
            decimals: 1
        },
        {
            id: "energyChart",
            label: "Energy (kWh)",
            field: "energy",
            decimals: 6
        }
    ];

    if (!chartSettings.some(item => getElement(item.id))) {
        return;
    }

    if (typeof Chart === "undefined") {
        console.error("Chart.js is not loaded.");
        return;
    }

    try {

        const response = await fetch("/api/readings", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Could not fetch readings");
        }

        const readings = await response.json();

        const latestFive = Array.isArray(readings)
            ? readings.slice(0, 5).reverse()
            : [];

        const labels = latestFive.map((item, index) =>
            "Reading " + (index + 1)
        );

        chartSettings.forEach(setting => {

            const canvas = getElement(setting.id);

            if (!canvas) return;

            const values = latestFive.map(item =>
                Number(item[setting.field]) || 0
            );

            let yMin;
            let yMax;

            if (setting.field === "voltage" && values.length > 0) {

                const minimum = Math.min(...values);
                const maximum = Math.max(...values);

                const padding = Math.max(
                    (maximum - minimum) * 0.3,
                    2
                );

                yMin = Math.floor(minimum - padding);
                yMax = Math.ceil(maximum + padding);
            }

            if (energyCharts[setting.id]) {

                const chart = energyCharts[setting.id];

                chart.data.labels = labels;
                chart.data.datasets[0].data = values;

                if (setting.field === "voltage" && values.length > 0) {
                    chart.options.scales.y.min = yMin;
                    chart.options.scales.y.max = yMax;
                }

                chart.update();
                return;
            }

            energyCharts[setting.id] = new Chart(
                canvas.getContext("2d"),
                {
                    type: "line",
                    data: {
                        labels: labels,
                        datasets: [{
                            label: setting.label,
                            data: values,
                            borderWidth: 2,
                            tension: 0.2,
                            fill: false,
                            pointRadius: 5,
                            pointHoverRadius: 7
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: {
                                display: true
                            },
                            tooltip: {
                                callbacks: {
                                    label: function(context) {
                                        return setting.label + ": " +
                                            Number(context.raw).toFixed(setting.decimals);
                                    }
                                }
                            }
                        },
                        scales: {
                            x: {
                                title: {
                                    display: true,
                                    text: "Latest Readings"
                                }
                            },
                            y: {
                                min: setting.field === "voltage" ? yMin : undefined,
                                max: setting.field === "voltage" ? yMax : undefined,
                                beginAtZero: setting.field !== "voltage"
                            }
                        }
                    }
                }
            );
        });

    } catch (error) {
        console.error("Graph loading error:", error);
    }
}

if (isGraphsPage) {
    loadGraphs();
    setInterval(loadGraphs, 5000);
}

// ==========================================
// 5. READING HISTORY
// ==========================================

async function loadHistory() {

    const table = getElement("historyTable");

    if (!table) return;

    try {

        const response = await fetch("/api/readings", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Unable to load history");
        }

        const readings = await response.json();

        if (!Array.isArray(readings) || readings.length === 0) {

            table.innerHTML = `
                <tr>
                    <td colspan="6">No reading history available.</td>
                </tr>
            `;

            return;
        }

        table.innerHTML = readings.map(item => `
            <tr>
                <td>${escapeHTML(item.id)}</td>
                <td>${escapeHTML(item.timestamp)}</td>
                <td>${formatNumber(item.voltage)}</td>
                <td>${formatNumber(item.current)}</td>
                <td>${formatNumber(item.power)}</td>
                <td>${formatNumber(item.energy, 6)}</td>
            </tr>
        `).join("");

    } catch (error) {

        console.error("History error:", error);

        table.innerHTML = `
            <tr>
                <td colspan="6">Unable to load reading history.</td>
            </tr>
        `;
    }
}

window.loadHistory = loadHistory;

if (getElement("historyTable")) {
    loadHistory();
    setInterval(loadHistory, 10000);
}

// ==========================================
// 6. ALERT MANAGEMENT
// NEW ALERTS + RESOLVED ALERTS + COUNTERS
// ==========================================

async function loadAlerts() {

    const newTable = getElement("newAlertsTable");
    const resolvedTable = getElement("resolvedAlertsTable");

    const activeCount = getElement("activeAlertsCount");
    const resolvedCount = getElement("resolvedAlertsCount");

    if (!newTable || !resolvedTable) {
        return;
    }

    if (isAlertsLoading) {
        return;
    }

    isAlertsLoading = true;

    const refreshButton = document.querySelector(
        ".page-heading button"
    );

    try {

        if (refreshButton) {
            refreshButton.disabled = true;
            refreshButton.textContent = "Refreshing...";
        }

        const response = await fetch("/api/alerts", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Unable to load alerts");
        }

        const alerts = await response.json();

        if (!Array.isArray(alerts)) {
            throw new Error("Invalid alert data received");
        }

        // Separate active and resolved alerts
        const newAlerts = alerts.filter(alert =>
            String(alert.status || "Active").toLowerCase() === "active"
        );

        const resolvedAlerts = alerts.filter(alert =>
            String(alert.status || "").toLowerCase() === "resolved"
        );

        // UPDATE ALERT COUNTERS
        if (activeCount) {
            activeCount.textContent = newAlerts.length;
        }

        if (resolvedCount) {
            resolvedCount.textContent = resolvedAlerts.length;
        }

        // DISPLAY NEW ALERTS
        if (newAlerts.length === 0) {

            newTable.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-message">
                        No new alerts. All faults are currently resolved.
                    </td>
                </tr>
            `;

        } else {

            newTable.innerHTML = newAlerts.map(alert => `
                <tr>
                    <td>${escapeHTML(alert.id)}</td>
                    <td>${escapeHTML(alert.timestamp)}</td>
                    <td>${escapeHTML(alert.alert_type)}</td>
                    <td>${escapeHTML(alert.message)}</td>
                    <td>
                        <span class="alert-status active">
                            Active
                        </span>
                    </td>
                    <td>
                        <button
                            type="button"
                            onclick="resolveAlert(${Number(alert.id)})">
                            Resolve
                        </button>
                    </td>
                </tr>
            `).join("");
        }

        // DISPLAY RESOLVED ALERTS
        if (resolvedAlerts.length === 0) {

            resolvedTable.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-message">
                        No resolved alerts available.
                    </td>
                </tr>
            `;

        } else {

            resolvedTable.innerHTML = resolvedAlerts.map(alert => `
                <tr>
                    <td>${escapeHTML(alert.id)}</td>
                    <td>${escapeHTML(alert.timestamp)}</td>
                    <td>${escapeHTML(alert.alert_type)}</td>
                    <td>${escapeHTML(alert.message)}</td>
                    <td>
                        <span class="alert-status resolved">
                            Resolved
                        </span>
                    </td>
                    <td>
                        <span>Completed</span>
                    </td>
                </tr>
            `).join("");
        }

    } catch (error) {

        console.error("Alerts error:", error);

        newTable.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    Unable to load new alerts.
                </td>
            </tr>
        `;

        resolvedTable.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    Unable to load resolved alerts.
                </td>
            </tr>
        `;

    } finally {

        isAlertsLoading = false;

        if (refreshButton) {
            refreshButton.disabled = false;
            refreshButton.textContent = "Refresh Alerts";
        }
    }
}

// ==========================================
// RESOLVE ALERT
// ==========================================

async function resolveAlert(alertId) {

    try {

        const response = await fetch(
            `/api/alerts/${alertId}/resolve`,
            {
                method: "POST"
            }
        );

        if (!response.ok) {
            throw new Error("Unable to resolve alert");
        }

        await loadAlerts();

    } catch (error) {

        console.error("Resolve alert error:", error);

        alert("Unable to resolve this alert.");
    }
}

window.loadAlerts = loadAlerts;
window.resolveAlert = resolveAlert;

// LOAD AND AUTOMATICALLY REFRESH ALERTS

if (getElement("newAlertsTable") &&
    getElement("resolvedAlertsTable")) {

    loadAlerts();

    setInterval(loadAlerts, 10000);
}

// ==========================================
// 7. OLD MANUAL TEST FAULT BUTTON
// ==========================================

const faultButton = getElement("testFaultButton");

if (faultButton) {

    faultButton.addEventListener("click", async function () {

        const result = getElement("faultResult");
        const popup = getElement("faultPopup");
        const title = getElement("faultTitle");
        const message = getElement("faultPopupMessage");

        faultButton.disabled = true;
        faultButton.textContent = "Testing...";

        try {

            const response = await fetch("/api/alerts", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    alert_type: "Simulated Fault",
                    message: "A simulated electrical fault was detected.",
                    status: "Active"
                })
            });

            if (!response.ok) {
                throw new Error("Fault test failed");
            }

            if (result) {
                result.textContent = "Fault detected successfully!";
            }

            if (title) {
                title.textContent = "Fault Detected!";
            }

            if (message) {
                message.textContent =
                    "A simulated electrical fault alert has been generated.";
            }

            if (popup) {
                popup.style.display = "flex";
            }

            if (typeof window.loadAlerts === "function") {
                window.loadAlerts();
            }

        } catch (error) {

            console.error("Fault test error:", error);

            if (result) {
                result.textContent = "Unable to perform fault test.";
            }

            alert("Fault test failed. Please check the server.");

        } finally {

            faultButton.disabled = false;
            faultButton.textContent = "Test Fault";
        }
    });
}

// Close old fault popup if present
const closeFaultButton = getElement("closeFaultAlert");

if (closeFaultButton) {

    closeFaultButton.addEventListener("click", function () {

        const popup = getElement("faultPopup");

        if (popup) {
            popup.style.display = "none";
        }
    });
}

// ==========================================
// 8. ELECTRICITY BILL CALCULATOR
// ==========================================

function calculateBill() {

    const rateElement = getElement("unitRate");
    const energyElement = getElement("billEnergy");
    const billElement = getElement("estimatedBill");

    if (!rateElement || !energyElement || !billElement) {
        return;
    }

    const rate = Number(rateElement.value);
    const energy = Number(energyElement.value);

    if (
        rateElement.value.trim() === "" ||
        energyElement.value.trim() === "" ||
        !Number.isFinite(rate) ||
        !Number.isFinite(energy) ||
        rate < 0 ||
        energy < 0
    ) {

        billElement.textContent = "Please enter valid values.";
        return;
    }

    const totalBill = rate * energy;

    billElement.textContent = "₹" + totalBill.toFixed(2);
}

window.calculateBill = calculateBill;

// ==========================================
// END OF JAVASCRIPT
// ==========================================
