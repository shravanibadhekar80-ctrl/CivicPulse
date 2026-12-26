
require("dotenv").config();

const readline = require("readline/promises");
const bcrypt = require("bcryptjs");
const db = require("./config/db");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function createAdmin() {
    try {
        console.log("\n===== CivicPulse Admin Setup =====\n");

        const fullName = await rl.question("Enter admin name: ");
        const email = await rl.question("Enter admin email: ");
        const password = await rl.question("Enter admin password: ");

        if (!fullName.trim() || !email.trim() || password.length < 8) {
            console.log("Please enter valid details. Password must be at least 8 characters.");
            return;
        }

        const [existingUser] = await db.query(
            "SELECT user_id FROM users WHERE email = ?",
            [email.trim()]
        );

        if (existingUser.length > 0) {
            console.log("An account with this email already exists.");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await db.query(
            `INSERT INTO users
            (full_name, email, password_hash, role)
            VALUES (?, ?, ?, 'admin')`,
            [fullName.trim(), email.trim(), hashedPassword]
        );

        console.log("\nAdmin account created successfully!");

    } catch (error) {
        console.error("Admin creation error:", error.message);

    } finally {
        rl.close();
        await db.end();
    }
}

createAdmin();
