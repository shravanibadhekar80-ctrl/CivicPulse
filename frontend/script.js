
console.log("Welcome to CivicPulse - PCMC!");

// =====================================
// 1. CITIZEN REGISTRATION
// =====================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const full_name = document.getElementById("fullName").value.trim();
        const email = document.getElementById("email").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        if (password !== confirmPassword) {
            alert("Passwords do not match!");
            return;
        }

        try {
            const response = await fetch("http://localhost:5000/api/auth/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    full_name,
                    email,
                    phone,
                    password
                })
            });

            const data = await response.json();

            if (response.ok) {
                alert(data.message);
                registerForm.reset();
                window.location.href = "login.html";
            } else {
                alert(data.message);
            }

        } catch (error) {
            console.error("Registration error:", error);
            alert("Unable to connect to server. Please try again.");
        }
    });
}


// =====================================
// 2. LOGIN - ADMIN AND CITIZEN
// =====================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const role = document.getElementById("role").value;

        if (!role) {
            alert("Please select your role.");
            return;
        }

        try {
            const response = await fetch("http://localhost:5000/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Login failed.");
                return;
            }

            if (data.user.role !== role) {
                alert("Selected role does not match your account.");
                return;
            }

            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));

            alert("Login successful! Welcome " + data.user.full_name);

            if (data.user.role === "admin") {
                window.location.href = "admin-dashboard.html";
            } else if (data.user.role === "citizen") {
                window.location.href = "citizen-dashboard.html";
            } else {
                alert("Invalid user role.");
            }

        } catch (error) {
            console.error("Login error:", error);
            alert("Unable to connect to server.");
        }
    });
}


// =====================================
// 3. SUBMIT COMPLAINT
// =====================================

const complaintForm = document.getElementById("complaintForm");

if (complaintForm) {
    complaintForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const token = localStorage.getItem("token");

        if (!token) {
            alert("Please login first.");
            window.location.href = "login.html";
            return;
        }

       const latitudeValue = document.getElementById("latitude").value;
const longitudeValue = document.getElementById("longitude").value;

if (!latitudeValue || !longitudeValue) {
    alert("Please select the complaint location on the map.");
    return;
}

const complaintData = {
    title: document.getElementById("title").value,
    category_id: Number(document.getElementById("category").value),
    description: document.getElementById("description").value,
    area: document.getElementById("area").value,
    address: document.getElementById("address").value,
    severity: document.getElementById("severity").value,
    latitude: Number(latitudeValue),
    longitude: Number(longitudeValue)
};

        try {
            const response = await fetch("http://localhost:5000/api/complaints", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(complaintData)
            });

            const data = await response.json();

            if (response.ok) {
                alert(
                    data.message +
                    "\nComplaint ID: " + data.complaint_id
                );

                window.location.href = "citizen-dashboard.html";
            } else {
                alert(data.message || "Unable to submit complaint.");
            }

        } catch (error) {
            console.error("Complaint submission error:", error);
            alert("Unable to connect to the server.");
        }
    });
}


// =====================================
// 4. SAFE HTML DISPLAY FUNCTION
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// =====================================
// 5. CITIZEN DASHBOARD
// =====================================

async function loadCitizenDashboard() {

    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!token || !user) {
        window.location.href = "login.html";
        return;
    }

    if (user.role !== "citizen") {
        alert("Access denied. Citizen only.");
        window.location.href = "login.html";
        return;
    }

    const welcomeUser = document.getElementById("welcomeUser");

    if (welcomeUser) {
        welcomeUser.textContent = "Welcome, " + user.full_name;
    }

    try {
        const response = await fetch("http://localhost:5000/api/my-complaints", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Unable to load complaints.");

            if (response.status === 401) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                window.location.href = "login.html";
            }

            return;
        }

        const complaints = data.complaints;

        document.getElementById("totalComplaints").textContent =
            complaints.length;

        document.getElementById("pendingComplaints").textContent =
            complaints.filter(c => c.status === "pending").length;

        document.getElementById("inProgressComplaints").textContent =
            complaints.filter(c => c.status === "in_progress").length;

        document.getElementById("resolvedComplaints").textContent =
            complaints.filter(c => c.status === "resolved").length;

        const tableBody = document.getElementById("complaintsTableBody");

        if (complaints.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="8">No complaints submitted yet.</td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = complaints.map(c => `
            <tr>
                <td>${c.complaint_id}</td>
                <td>${escapeHTML(c.title)}</td>
                <td>${escapeHTML(c.category_name)}</td>
                <td>${escapeHTML(c.area)}</td>
                <td>
                    <span class="severity-badge severity-${escapeHTML(c.severity)}">
                        ${escapeHTML(c.severity)}
                    </span>
                </td>
                <td>
                    <span class="status-badge status-${escapeHTML(c.status)}">
                        ${escapeHTML(c.status.replace("_", " "))}
                    </span>
                </td>
                <td>${new Date(c.created_at).toLocaleDateString("en-IN")}</td>
                <td>
                    <a href="complaint-details.html?id=${encodeURIComponent(c.complaint_id)}">
                        View Details
                    </a>
                </td>
            </tr>
        `).join("");

    } catch (error) {
        console.error("Citizen dashboard error:", error);
        alert("Unable to connect to the server.");
    }
}


// Run only on Citizen Dashboard
if (document.getElementById("complaintsTableBody")) {
    loadCitizenDashboard();
}


// =====================================
// 6. REFRESH CITIZEN COMPLAINTS
// =====================================

const refreshButton = document.getElementById("refreshComplaintsBtn");

if (refreshButton) {
    refreshButton.addEventListener("click", function () {
        loadCitizenDashboard();
    });
}



// =====================================
// 7. COMPLAINT DETAILS + STATUS HISTORY
// =====================================

async function loadComplaintDetails() {
    const detailsContainer = document.getElementById("complaintDetails");
    const token = localStorage.getItem("token");

    if (!token) {
        alert("Please login to continue.");
        window.location.href = "login.html";
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const complaintId = params.get("id");

    if (!complaintId || !/^\d+$/.test(complaintId)) {
        detailsContainer.innerHTML = "<p>Invalid complaint ID.</p>";
        return;
    }

    try {
        // Fetch complaint details
        const response = await fetch(
            `http://localhost:5000/api/my-complaints/${complaintId}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

console.log("Complaint API Response:", data);

const complaint = data.complaint || data;
        if (!response.ok) {
            if (response.status === 401) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                window.location.href = "login.html";
                return;
            }

            throw new Error(complaint.message || "Unable to load complaint.");
        }

        detailsContainer.innerHTML = `
            <div class="complaint-detail-item">
                <strong>Complaint ID</strong>
                <p>${escapeHTML(complaint.complaint_id)}</p>
            </div>

            <div class="complaint-detail-item">
                <strong>Title</strong>
                <p>${escapeHTML(complaint.title)}</p>
            </div>

            <div class="complaint-detail-item">
                <strong>Description</strong>
                <p>${escapeHTML(complaint.description)}</p>
            </div>

            <div class="complaint-detail-item">
                <strong>Category</strong>
                <p>${escapeHTML(complaint.category_name)}</p>
            </div>

            <div class="complaint-detail-item">
                <strong>Area</strong>
                <p>${escapeHTML(complaint.area)}</p>
            </div>

            <div class="complaint-detail-item">
                <strong>Address</strong>
                <p>${escapeHTML(complaint.address || "Not provided")}</p>
            </div>

            <div class="complaint-detail-item">
                <strong>Severity</strong>
                <p>${escapeHTML(complaint.severity)}</p>
            </div>

            <div class="complaint-detail-item">
                <strong>Current Status</strong>
                <p>${escapeHTML(complaint.status.replace("_", " "))}</p>
            </div>

            <div class="complaint-detail-item">
                <strong>Submitted Date</strong>
                <p>${new Date(complaint.created_at).toLocaleDateString("en-IN")}</p>
            </div>
        `;

        // Load status history after complaint details
        await loadStatusHistory(complaintId);

    } catch (error) {
        console.error("Complaint details error:", error);
        detailsContainer.innerHTML =
            "<p>Unable to load complaint details.</p>";
    }
}



// =====================================
// LOAD COMPLAINT STATUS HISTORY
// =====================================


async function loadStatusHistory(complaintId) {
    const historyContainer = document.getElementById("statusHistory");
    const token = localStorage.getItem("token");

    if (!historyContainer) return;

    historyContainer.innerHTML = "<p>Loading status history...</p>";

    try {
        const response = await fetch(
            `http://localhost:5000/api/my-complaints/${complaintId}/history`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const history = await response.json();

        if (!response.ok) {
            throw new Error(history.message || "Unable to load status history.");
        }

        if (!Array.isArray(history) || history.length === 0) {
            historyContainer.innerHTML =
                "<p>No status updates available yet.</p>";
            return;
        }

        historyContainer.innerHTML = history.map(item => {
            const oldStatus = item.old_status
                ? item.old_status.replaceAll("_", " ")
                : "Initial";

            const newStatus = item.new_status
                ? item.new_status.replaceAll("_", " ")
                : "Unknown";

            const formattedDate = item.updated_at
                ? new Date(item.updated_at).toLocaleString("en-IN")
                : "Date unavailable";

            return `
                <div class="timeline-item">
                    <div class="timeline-marker"></div>

                    <div class="timeline-content">
                        <span class="timeline-status">
                            ${escapeHTML(newStatus)}
                        </span>

                        <p class="timeline-transition">
                            ${escapeHTML(oldStatus)} →
                            ${escapeHTML(newStatus)}
                        </p>

                        <p class="timeline-remarks">
                            ${escapeHTML(item.remarks || "No remarks provided")}
                        </p>

                        <small class="timeline-date">
                            ${escapeHTML(formattedDate)}
                        </small>
                    </div>
                </div>
            `;
        }).join("");

    } catch (error) {
        console.error("Status history error:", error);

        historyContainer.innerHTML =
            "<p>Unable to load complaint history.</p>";
    }
}



// =====================================
// ADMIN ANALYTICS CHARTS
// =====================================

let statusChartInstance = null;
let categoryChartInstance = null;
let areaChartInstance = null;

async function loadAdminAnalytics() {

    const token = localStorage.getItem("token");

    try {
        const response = await fetch(
            "http://localhost:5000/api/admin/analytics",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Analytics loading failed.");
        }

        if (typeof Chart === "undefined") {
            throw new Error("Chart.js library is not loaded.");
        }

        // 1. COMPLAINTS BY STATUS

        const statusCanvas = document.getElementById("statusChart");

        if (statusCanvas) {
            if (statusChartInstance) statusChartInstance.destroy();

            statusChartInstance = new Chart(statusCanvas, {
                type: "doughnut",
                data: {
                    labels: data.statusData.map(item =>
                        item.status.replaceAll("_", " ").toUpperCase()
                    ),
                    datasets: [{
                        label: "Complaints",
                        data: data.statusData.map(item =>
                            Number(item.total)
                        )
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true
                }
            });
        }

        // 2. COMPLAINTS BY CATEGORY

        const categoryCanvas = document.getElementById("categoryChart");

        if (categoryCanvas) {
            if (categoryChartInstance) categoryChartInstance.destroy();

            categoryChartInstance = new Chart(categoryCanvas, {
                type: "bar",
                data: {
                    labels: data.categoryData.map(item => item.category),
                    datasets: [{
                        label: "Complaints",
                        data: data.categoryData.map(item =>
                            Number(item.total)
                        )
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                precision: 0
                            }
                        }
                    }
                }
            });
        }

        // 3. COMPLAINTS BY AREA

        const areaCanvas = document.getElementById("areaChart");

        if (areaCanvas) {
            if (areaChartInstance) areaChartInstance.destroy();

            areaChartInstance = new Chart(areaCanvas, {
                type: "bar",
                data: {
                    labels: data.areaData.map(item => item.area),
                    datasets: [{
                        label: "Complaints",
                        data: data.areaData.map(item =>
                            Number(item.total)
                        )
                    }]
                },
                options: {
                    indexAxis: "y",
                    responsive: true,
                    maintainAspectRatio: true,
                    scales: {
                        x: {
                            beginAtZero: true,
                            ticks: {
                                precision: 0
                            }
                        }
                    }
                }
            });
        }

        console.log("Admin analytics loaded successfully!");

    } catch (error) {
        console.error("Admin analytics error:", error);
    }
}

// =====================================
// 8. ADMIN DASHBOARD
// =====================================

async function loadAdminDashboard() {

    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!token || !user) {
        window.location.href = "login.html";
        return;
    }

    if (user.role !== "admin") {
        alert("Access denied. Admin only.");
        window.location.href = "login.html";
        return;
    }

    const welcomeUser = document.getElementById("welcomeUser");

    if (welcomeUser) {
        welcomeUser.textContent = "Welcome, " + user.full_name;
    }

    try {
        const response = await fetch("http://localhost:5000/api/admin/complaints", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Unable to load complaints.");

            if (response.status === 401) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                window.location.href = "login.html";
            }

            return;
        }

        const complaints = data.complaints;

        document.getElementById("adminTotalComplaints").textContent =
            complaints.length;

        document.getElementById("adminPendingComplaints").textContent =
            complaints.filter(c => c.status === "pending").length;

        document.getElementById("adminInProgressComplaints").textContent =
            complaints.filter(c => c.status === "in_progress").length;

        document.getElementById("adminResolvedComplaints").textContent =
            complaints.filter(c => c.status === "resolved").length;

        const tableBody = document.getElementById("adminComplaintsTable");

        if (complaints.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="9">No complaints available.</td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = complaints.map(c => `
            <tr>
                <td>${c.complaint_id}</td>
                <td>${escapeHTML(c.citizen_name)}</td>
                <td>${escapeHTML(c.title)}</td>
                <td>${escapeHTML(c.category_name)}</td>
                <td>${escapeHTML(c.area)}</td>
                <td>
                    <span class="severity-badge severity-${escapeHTML(c.severity)}">
                        ${escapeHTML(c.severity)}
                    </span>
                </td>
                <td>
                    <span class="status-badge status-${escapeHTML(c.status)}">
                        ${escapeHTML(c.status.replace("_", " "))}
                    </span>
                </td>
                <td>${new Date(c.created_at).toLocaleDateString("en-IN")}</td>
                <td>
                    <select class="admin-status-select" data-id="${c.complaint_id}">
                        <option value="pending" ${c.status === "pending" ? "selected" : ""}>Pending</option>
                        <option value="in_progress" ${c.status === "in_progress" ? "selected" : ""}>In Progress</option>
                        <option value="resolved" ${c.status === "resolved" ? "selected" : ""}>Resolved</option>
                        <option value="rejected" ${c.status === "rejected" ? "selected" : ""}>Rejected</option>
                    </select>

                    <button type="button" class="update-status-btn" data-id="${c.complaint_id}">
                        Update
                    </button>
                </td>
            </tr>
        `).join("");

    } catch (error) {
        console.error("Admin dashboard error:", error);
        alert("Unable to connect to the server.");
    }
}


// Run only on Admin Dashboard
if (document.getElementById("adminComplaintsTable")) {
    loadAdminDashboard();

    loadAdminAnalytics();
}


// =====================================
// 9. ADMIN UPDATE COMPLAINT STATUS
// =====================================

const adminTable = document.getElementById("adminComplaintsTable");

if (adminTable) {

    adminTable.addEventListener("click", async function (event) {

        const button = event.target.closest(".update-status-btn");

        if (!button) {
            return;
        }

        const complaintId = button.dataset.id;

        const select = adminTable.querySelector(
            `.admin-status-select[data-id="${complaintId}"]`
        );

        if (!select) {
            alert("Status selection not found.");
            return;
        }

        const status = select.value;
        const remarks = prompt("Enter remarks (optional):");

        if (remarks === null) {
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            alert("Please login again.");
            window.location.href = "login.html";
            return;
        }

        try {
            button.disabled = true;

            const response = await fetch(
                `http://localhost:5000/api/admin/complaints/${complaintId}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        status,
                        remarks
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Unable to update status.");
                return;
            }

            alert(data.message);

            await loadAdminDashboard();

        } catch (error) {
            console.error("Status update error:", error);
            alert("Unable to connect to the server.");

        } finally {
            button.disabled = false;
        }
    });
}


// =====================================
// 10. LOGOUT
// =====================================

function logout() {

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    window.location.href = "login.html";
}


// =====================================
// PCMC COMPLAINT LOCATION MAP
// =====================================

let complaintMapInstance = null;
let complaintMarkers = [];

async function loadComplaintMap() {

    const mapContainer = document.getElementById("complaintMap");

    if (!mapContainer) {
        console.error("Complaint map container not found.");
        return;
    }

    console.log("Initializing PCMC complaint map...");

    const token = localStorage.getItem("token");

    if (!token) {
        mapContainer.innerHTML = "Please login as admin.";
        return;
    }

    if (typeof L === "undefined") {
        mapContainer.innerHTML = "Leaflet library is not loaded.";
        console.error("Leaflet is missing.");
        return;
    }

    try {

        // Initialize map
        if (!complaintMapInstance) {

            complaintMapInstance = L.map("complaintMap").setView(
                [18.6298, 73.7997],
                12
            );

           

L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    {
        attribution: "Tiles &copy; Esri",
        maxZoom: 19
    }
).addTo(complaintMapInstance);


        }

        // Fetch complaint locations
        const response = await fetch(
            "http://localhost:5000/api/admin/map-data",
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const complaints = await response.json();

        if (!response.ok) {
            throw new Error(
                complaints.message || "Unable to fetch map data."
            );
        }

        // Remove existing markers
        complaintMarkers.forEach(marker => {
            complaintMapInstance.removeLayer(marker);
        });

        complaintMarkers = [];

        // Display complaint markers
        complaints.forEach(complaint => {

            const lat = Number(complaint.latitude);
            const lng = Number(complaint.longitude);

            if (
                !Number.isFinite(lat) ||
                !Number.isFinite(lng) ||
                lat < -90 || lat > 90 ||
                lng < -180 || lng > 180
            ) {
                return;
            }

            const marker = L.marker([lat, lng])
                .addTo(complaintMapInstance);

            marker.bindPopup(`
                <strong>${escapeHTML(complaint.title)}</strong>
                <p>Area: ${escapeHTML(complaint.area)}</p>
                <p>Status: ${escapeHTML(complaint.status)}</p>
                <p>Severity: ${escapeHTML(complaint.severity)}</p>
            `);

            complaintMarkers.push(marker);
        });

        // Fix map display size
        setTimeout(() => {
            complaintMapInstance.invalidateSize();
        }, 300);

        console.log(
            "PCMC map loaded successfully.",
            "Total markers:",
            complaintMarkers.length
        );

        if (complaintMarkers.length === 0) {
            console.warn(
                "No valid complaint coordinates found in database."
            );
        }

    } catch (error) {

        console.error("Complaint map error:", error);

        mapContainer.innerHTML =
            "Unable to load complaint map. Check browser console.";
    }
}


// Make function accessible for debugging
window.loadComplaintMap = loadComplaintMap;


// Initialize map after HTML is ready
function initializeComplaintMap() {

    if (document.getElementById("complaintMap")) {
        loadComplaintMap();
    }

}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeComplaintMap
    );
} else {
    initializeComplaintMap();
}
let citizenComplaintMap = null;
let citizenComplaintMarker = null;

function initializeCitizenComplaintMap() {
    const mapElement = document.getElementById("citizenComplaintMap");

    if (!mapElement) return;

    if (typeof L === "undefined") {
        console.error("Leaflet library not loaded.");
        return;
    }

    citizenComplaintMap = L.map("citizenComplaintMap")
        .setView([18.6298, 73.7997], 12);

    L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
        {
            attribution: "Tiles &copy; Esri",
            maxZoom: 19
        }
    ).addTo(citizenComplaintMap);

    citizenComplaintMap.on("click", function(event) {
        const lat = event.latlng.lat;
        const lng = event.latlng.lng;

        document.getElementById("latitude").value = lat.toFixed(7);
        document.getElementById("longitude").value = lng.toFixed(7);

        document.getElementById("selectedLocationText").textContent =
            `Selected location: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;

        if (citizenComplaintMarker) {
            citizenComplaintMap.removeLayer(citizenComplaintMarker);
        }

        citizenComplaintMarker = L.marker([lat, lng])
            .addTo(citizenComplaintMap);

        citizenComplaintMarker
            .bindPopup("Complaint location selected")
            .openPopup();
    });

    setTimeout(() => {
        citizenComplaintMap.invalidateSize();
    }, 250);
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeCitizenComplaintMap);
} else {
    initializeCitizenComplaintMap();
}
// Load complaint details page
if (document.getElementById("complaintDetails")) {
    loadComplaintDetails();
}