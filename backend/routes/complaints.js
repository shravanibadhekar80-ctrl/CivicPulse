
const express = require("express");
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

const router = express.Router();

// =====================================
// SUBMIT A NEW COMPLAINT
// =====================================

router.post("/", verifyToken, async (req, res) => {
    try {
        const {
            title,
            category_id,
            description,
            area,
            address,
            severity,
            latitude,
            longitude
        } = req.body;

        // Only citizens can submit complaints
        if (req.user.role !== "citizen") {
            return res.status(403).json({
                message: "Only citizens can submit complaints."
            });
        }

        // Validate required fields
        if (
            !title || !category_id || !description ||
            !area || !address || !severity
        ) {
            return res.status(400).json({
                message: "Please fill in all required fields."
            });
        }

        // Validate coordinates
        if (
            latitude === undefined ||
            longitude === undefined ||
            !Number.isFinite(Number(latitude)) ||
            !Number.isFinite(Number(longitude)) ||
            Number(latitude) < -90 ||
            Number(latitude) > 90 ||
            Number(longitude) < -180 ||
            Number(longitude) > 180
        ) {
            return res.status(400).json({
                message: "Please select a valid complaint location."
            });
        }

        // Validate severity
        const validSeverities = ["low", "medium", "high"];

        if (!validSeverities.includes(severity)) {
            return res.status(400).json({
                message: "Invalid severity selected."
            });
        }

        // Check whether category exists
        const [categories] = await db.query(
            "SELECT category_id FROM categories WHERE category_id = ?",
            [category_id]
        );

        if (categories.length === 0) {
            return res.status(400).json({
                message: "Invalid complaint category."
            });
        }

        // Save complaint with location coordinates
        const [result] = await db.query(
            `INSERT INTO complaints
            (
                user_id,
                category_id,
                title,
                description,
                area,
                address,
                latitude,
                longitude,
                severity,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
            [
                req.user.user_id,
                category_id,
                title.trim(),
                description.trim(),
                area,
                address.trim(),
                Number(latitude),
                Number(longitude),
                severity
            ]
        );

        // Success response
        res.status(201).json({
            message: "Complaint submitted successfully!",
            complaint_id: result.insertId
        });

    } catch (error) {
        console.error(
            "Complaint submission error:",
            error.message
        );

        res.status(500).json({
            message: "Unable to submit complaint."
        });
    }
});

module.exports = router;
