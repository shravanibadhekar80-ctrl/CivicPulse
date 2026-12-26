
const express = require("express");
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

const router = express.Router();

// Admin-only access
function verifyAdmin(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).json({
            message: "Admin access only."
        });
    }

    next();
}

// Get all complaints
router.get("/complaints", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [complaints] = await db.query(
            `SELECT
                c.complaint_id,
                c.title,
                c.description,
                c.area,
                c.address,
                c.severity,
                c.status,
                c.created_at,
                cat.category_name,
                u.full_name AS citizen_name,
                u.email AS citizen_email
            FROM complaints c
            JOIN categories cat
                ON c.category_id = cat.category_id
            JOIN users u
                ON c.user_id = u.user_id
            ORDER BY c.created_at DESC`
        );

        res.json({
            message: "Complaints fetched successfully.",
            complaints: complaints
        });

    } catch (error) {
        console.error("Admin complaints error:", error.message);

        res.status(500).json({
            message: "Unable to fetch complaints."
        });
    }
});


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
            throw new Error(data.message || "Unable to load analytics.");
        }

        // Status Chart
        const statusLabels = data.statusData.map(item =>
            item.status.replaceAll("_", " ").toUpperCase()
        );

        const statusValues = data.statusData.map(item =>
            Number(item.total)
        );

        const statusCanvas = document.getElementById("statusChart");

        if (statusCanvas) {
            if (statusChartInstance) statusChartInstance.destroy();

            statusChartInstance = new Chart(statusCanvas, {
                type: "doughnut",
                data: {
                    labels: statusLabels,
                    datasets: [{
                        label: "Complaints",
                        data: statusValues
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true
                }
            });
        }

        // Category Chart
        const categoryLabels = data.categoryData.map(item =>
            item.category
        );

        const categoryValues = data.categoryData.map(item =>
            Number(item.total)
        );

        const categoryCanvas = document.getElementById("categoryChart");

        if (categoryCanvas) {
            if (categoryChartInstance) categoryChartInstance.destroy();

            categoryChartInstance = new Chart(categoryCanvas, {
                type: "bar",
                data: {
                    labels: categoryLabels,
                    datasets: [{
                        label: "Complaints",
                        data: categoryValues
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

        // Area Chart
        const areaLabels = data.areaData.map(item =>
            item.area
        );

        const areaValues = data.areaData.map(item =>
            Number(item.total)
        );

        const areaCanvas = document.getElementById("areaChart");

        if (areaCanvas) {
            if (areaChartInstance) areaChartInstance.destroy();

            areaChartInstance = new Chart(areaCanvas, {
                type: "bar",
                data: {
                    labels: areaLabels,
                    datasets: [{
                        label: "Complaints",
                        data: areaValues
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

    } catch (error) {
        console.error("Admin analytics error:", error);
    }
}

// =====================================
// UPDATE COMPLAINT STATUS
// =====================================

router.patch("/complaints/:id/status", verifyToken, verifyAdmin, async (req, res) => {

    const complaintId = Number(req.params.id);
    const { status, remarks } = req.body;

    const allowedStatuses = [
        "pending",
        "in_progress",
        "resolved",
        "rejected"
    ];

    if (!Number.isInteger(complaintId) || complaintId <= 0) {
        return res.status(400).json({
            message: "Invalid complaint ID."
        });
    }

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: "Invalid complaint status."
        });
    }

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [existing] = await connection.query(
            "SELECT status FROM complaints WHERE complaint_id = ? FOR UPDATE",
            [complaintId]
        );

        if (existing.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Complaint not found."
            });
        }

        const oldStatus = existing[0].status;

        if (oldStatus === status) {
            await connection.rollback();

            return res.json({
                message: "Complaint already has this status."
            });
        }

        await connection.query(
            "UPDATE complaints SET status = ? WHERE complaint_id = ?",
            [status, complaintId]
        );

        await connection.query(
            `INSERT INTO status_history
            (complaint_id, updated_by, old_status, new_status, remarks)
            VALUES (?, ?, ?, ?, ?)`,
            [
                complaintId,
                req.user.user_id,
                oldStatus,
                status,
                remarks || null
            ]
        );

        await connection.commit();

        res.json({
            message: "Complaint status updated successfully!",
            complaint_id: complaintId,
            old_status: oldStatus,
            new_status: status
        });

    } catch (error) {

        if (connection) {
            await connection.rollback();
        }

        console.error("Update complaint status error:", error.message);

        res.status(500).json({
            message: "Unable to update complaint status."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});

// =====================================
// ADMIN ANALYTICS API
// =====================================

router.get("/analytics", verifyToken, verifyAdmin, async (req, res) => {
    try {
        // 1. Complaints by status
        const [statusData] = await db.query(`
            SELECT status, COUNT(*) AS total
            FROM complaints
            GROUP BY status
        `);

        // 2. Complaints by category
        const [categoryData] = await db.query(`
            SELECT categories.category_name AS category,
                   COUNT(complaints.complaint_id) AS total
            FROM complaints
            JOIN categories
            ON complaints.category_id = categories.category_id
            GROUP BY categories.category_name
        `);

        // 3. Complaints by area
        const [areaData] = await db.query(`
            SELECT area, COUNT(*) AS total
            FROM complaints
            GROUP BY area
            ORDER BY total DESC
        `);

        res.json({
            statusData,
            categoryData,
            areaData
        });

    } catch (error) {
        console.error("Analytics error:", error.message);

        res.status(500).json({
            message: "Unable to load analytics."
        });
    }
});


// =====================================
// ADMIN COMPLAINT MAP API
// =====================================

router.get("/map-data", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [complaints] = await db.query(`
            SELECT
                complaint_id,
                title,
                category_id,
                area,
                latitude,
                longitude,
                severity,
                status
            FROM complaints
            WHERE latitude IS NOT NULL
              AND longitude IS NOT NULL
        `);

        res.json(complaints);

    } catch (error) {
        console.error("Map data error:", error.message);

        res.status(500).json({
            message: "Unable to load complaint map data."
        });
    }
});

module.exports = router;
