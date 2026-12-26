
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const db = require("./config/db");
const authRoutes = require("./routes/auth");
const complaintRoutes = require("./routes/complaints");
const myComplaintsRoutes = require("./routes/myComplaints");
const adminRoutes = require("./routes/admin");
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/my-complaints", myComplaintsRoutes);
app.use("/api/admin", adminRoutes);
app.get("/", (req, res) => {
    res.send("Welcome to CivicPulse - PCMC!");
});

// Test MySQL connection
app.get("/test-db", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT DATABASE() AS db_name");

        res.json({
            message: "MySQL connected successfully!",
            database: rows[0].db_name
        });

    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: "Database connection failed"
        });
    }
});

app.listen(process.env.PORT || 5000, () => {
    console.log("CivicPulse server is running!");
});
