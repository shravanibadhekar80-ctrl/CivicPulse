const express = require("express");
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

const router = express.Router();

// Get complaints submitted by logged-in citizen
router.get("/", verifyToken, async (req, res) => {
    try {
        if (req.user.role !== "citizen") {
            return res.status(403).json({
                message: "Access denied."
            });
        }

        const [complaints] = await db.query(
            `SELECT 
                c.complaint_id,
                c.title,
                c.description,
                c.area,
                c.severity,
                c.status,
                c.created_at,
                cat.category_name
            FROM complaints c
            JOIN categories cat
                ON c.category_id = cat.category_id
            WHERE c.user_id = ?
            ORDER BY c.created_at DESC`,
            [req.user.user_id]
        );

        res.json({
            complaints: complaints
        });

    } catch (error) {
        console.error("Fetch complaints error:", error.message);

        res.status(500).json({
            message: "Unable to fetch complaints."
        });
    }
});
// Get details of one complaint
router.get("/:id", verifyToken, async (req, res) => {
    try {
        if (req.user.role !== "citizen") {
            return res.status(403).json({
                message: "Access denied."
            });
        }

        const complaintId = Number(req.params.id);

        if (!Number.isInteger(complaintId) || complaintId <= 0) {
            return res.status(400).json({
                message: "Invalid complaint ID."
            });
        }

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
                cat.category_name
            FROM complaints c
            JOIN categories cat
                ON c.category_id = cat.category_id
            WHERE c.complaint_id = ?
            AND c.user_id = ?`,
            [complaintId, req.user.user_id]
        );

        if (complaints.length === 0) {
            return res.status(404).json({
                message: "Complaint not found."
            });
        }

        res.json({
            complaint: complaints[0]
        });

    } catch (error) {
        console.error("Complaint details error:", error.message);

        res.status(500).json({
            message: "Unable to fetch complaint details."
        });
    }
});
// Get status history of a complaint
router.get("/:id/history", verifyToken, async (req, res) => {
    const complaintId = Number(req.params.id);
    const userId = req.user.user_id;

    if (!Number.isInteger(complaintId) || complaintId <= 0) {
        return res.status(400).json({
            message: "Invalid complaint ID."
        });
    }

    try {
        // Check that this complaint belongs to the logged-in citizen
        const [complaints] = await db.query(
            `SELECT complaint_id
             FROM complaints
             WHERE complaint_id = ? AND user_id = ?`,
            [complaintId, userId]
        );

        if (complaints.length === 0) {
            return res.status(404).json({
                message: "Complaint not found."
            });
        }

        // Get status history
       const [history] = await db.query(
    `SELECT
        history_id,
        old_status,
        new_status,
        remarks,
        updated_at
     FROM status_history
     WHERE complaint_id = ?
     ORDER BY updated_at DESC`,
    [complaintId]
);

        res.json(history);

    } catch (error) {
        console.error("Status history error:", error.message);

        res.status(500).json({
            message: "Unable to fetch complaint history."
        });
    }
});
module.exports = router;