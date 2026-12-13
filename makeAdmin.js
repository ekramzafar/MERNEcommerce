
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const readline = require("readline");
const path = require("path");

dotenv.config({
    path: path.join(__dirname, "backend", "config", "config.env")
});

const User = require("./backend/models/userModel");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function makeAdmin() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing.");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("\nMongoDB connected successfully.\n");

        rl.question("Enter your registered login email: ", async (email) => {
            try {
                const normalizedEmail = email.trim().toLowerCase();

                if (!normalizedEmail) {
                    throw new Error("Email cannot be empty.");
                }

                const user = await User.findOne({
                    email: normalizedEmail
                });

                if (!user) {
                    throw new Error("No account found with this email.");
                }

                user.role = "admin";
                await user.save();

                console.log("\nADMIN ROLE UPDATED SUCCESSFULLY");
                console.log("Name:", user.name);
                console.log("Email:", user.email);
                console.log("Role:", user.role);

            } catch (error) {
                console.error("\nERROR:", error.message);
            } finally {
                rl.close();
                await mongoose.disconnect();
                console.log("\nMongoDB connection closed.");
            }
        });

    } catch (error) {
        console.error("ERROR:", error.message);
        rl.close();
        await mongoose.disconnect().catch(() => {});
        process.exitCode = 1;
    }
}

makeAdmin();
