
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({
    path: path.join(__dirname, "backend", "config", "config.env")
});

const User = require("./backend/models/userModel");

async function listUsers() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("\nREGISTERED USERS\n");

        const users = await User.find({})
            .select("name email role")
            .lean();

        if (users.length === 0) {
            console.log("No registered users found.");
        }

        users.forEach((user, index) => {
            console.log(`${index + 1}. Name: ${user.name}`);
            console.log(`   Email: ${user.email}`);
            console.log(`   Role: ${user.role || "user"}`);
            console.log("--------------------------------");
        });

        console.log(`Total users: ${users.length}`);

    } catch (error) {
        console.error("ERROR:", error.message);
    } finally {
        await mongoose.disconnect();
        console.log("MongoDB disconnected.");
    }
}

listUsers();
