
const mongoose = require("mongoose");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({
    path: path.join(__dirname, "backend", "config", "config.env")
});

const Product = require("./backend/models/productModel");

const products = [
    {
        name: "Apple iPhone 15",
        description: "Apple iPhone 15 with advanced camera, OLED display and powerful performance.",
        highlights: ["128GB Storage", "Advanced Dual Camera", "OLED Display"],
        specifications: [
            { title: "Brand", description: "Apple" },
            { title: "Storage", description: "128GB" },
            { title: "Display", description: "OLED" }
        ],
        price: 59999,
        cuttedPrice: 69999,
        images: [{
            public_id: "demo-iphone-15",
            url: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600"
        }],
        brand: {
            name: "Apple",
            logo: {
                public_id: "demo-apple",
                url: "https://logo.clearbit.com/apple.com"
            }
        },
        category: "Mobiles",
        stock: 20,
        warranty: 1
    },
    {
        name: "Samsung Galaxy Smartphone",
        description: "Samsung smartphone with a vibrant display and excellent performance.",
        highlights: ["AMOLED Display", "Long Battery Life", "Fast Charging"],
        specifications: [
            { title: "Brand", description: "Samsung" },
            { title: "Category", description: "Smartphone" }
        ],
        price: 24999,
        cuttedPrice: 29999,
        images: [{
            public_id: "demo-samsung",
            url: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600"
        }],
        brand: {
            name: "Samsung",
            logo: {
                public_id: "demo-samsung-logo",
                url: "https://logo.clearbit.com/samsung.com"
            }
        },
        category: "Mobiles",
        stock: 15,
        warranty: 1
    },
    {
        name: "Wireless Headphones",
        description: "Wireless headphones with comfortable ear cushions and clear sound.",
        highlights: ["Wireless Connectivity", "Comfort Fit", "Clear Audio"],
        specifications: [
            { title: "Type", description: "Wireless" },
            { title: "Connectivity", description: "Bluetooth" }
        ],
        price: 1999,
        cuttedPrice: 3499,
        images: [{
            public_id: "demo-headphones",
            url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600"
        }],
        brand: {
            name: "Sony",
            logo: {
                public_id: "demo-sony",
                url: "https://logo.clearbit.com/sony.com"
            }
        },
        category: "Electronics",
        stock: 30,
        warranty: 1
    },
    {
        name: "Smart Watch",
        description: "Smart watch with fitness tracking and notification support.",
        highlights: ["Fitness Tracking", "Notifications", "Digital Display"],
        specifications: [
            { title: "Type", description: "Smart Watch" },
            { title: "Connectivity", description: "Bluetooth" }
        ],
        price: 2999,
        cuttedPrice: 4999,
        images: [{
            public_id: "demo-smartwatch",
            url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600"
        }],
        brand: {
            name: "Titan",
            logo: {
                public_id: "demo-titan",
                url: "https://logo.clearbit.com/titan.co.in"
            }
        },
        category: "Electronics",
        stock: 25,
        warranty: 1
    },
    {
        name: "Laptop Computer",
        description: "Laptop for everyday productivity, office work and entertainment.",
        highlights: ["High Performance", "Portable Design", "HD Display"],
        specifications: [
            { title: "Type", description: "Laptop" },
            { title: "Usage", description: "Personal and Office" }
        ],
        price: 49999,
        cuttedPrice: 59999,
        images: [{
            public_id: "demo-laptop",
            url: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600"
        }],
        brand: {
            name: "Lenovo",
            logo: {
                public_id: "demo-lenovo",
                url: "https://logo.clearbit.com/lenovo.com"
            }
        },
        category: "Laptops",
        stock: 10,
        warranty: 1
    },
    {
        name: "Casual Fashion Shoes",
        description: "Comfortable casual shoes for everyday use.",
        highlights: ["Comfortable Fit", "Durable Sole", "Casual Design"],
        specifications: [
            { title: "Type", description: "Casual Shoes" },
            { title: "Usage", description: "Daily Wear" }
        ],
        price: 1499,
        cuttedPrice: 2499,
        images: [{
            public_id: "demo-shoes",
            url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600"
        }],
        brand: {
            name: "Nike",
            logo: {
                public_id: "demo-nike",
                url: "https://logo.clearbit.com/nike.com"
            }
        },
        category: "Fashion",
        stock: 18,
        warranty: 1
    }
];

async function seedProducts() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI missing in backend/config/config.env");
        }

        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected successfully.");

        const existingCount = await Product.countDocuments();

        if (existingCount > 0) {
            console.log(`Database already has ${existingCount} products.`);
            console.log("No products inserted to avoid duplicates.");
            return;
        }

        // Product schema requires a User ObjectId.
        // MongoDB does not enforce reference existence automatically.
        const demoUserId = new mongoose.Types.ObjectId();

        const productsToInsert = products.map(product => ({
            ...product,
            user: demoUserId
        }));

        const insertedProducts = await Product.insertMany(productsToInsert);

        console.log(`Successfully inserted ${insertedProducts.length} products.`);

        insertedProducts.forEach((product, index) => {
            console.log(`${index + 1}. ${product.name} | ${product.category} | ID: ${product._id}`);
        });

    } catch (error) {
        console.error("PRODUCT SEEDING FAILED:");
        console.error(error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
        console.log("MongoDB connection closed.");
    }
}

seedProducts();
