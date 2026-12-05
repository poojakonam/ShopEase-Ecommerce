
const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");
const bcrypt = require("bcryptjs");

dotenv.config();

const app = express();

// Import Models
const Product = require("./models/Product");
const Order = require("./models/Order");

// User Schema
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true
    }
});

const User = mongoose.models.User ||
    mongoose.model("User", userSchema);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Home Page
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// -------------------------------
// USER REGISTRATION
// -------------------------------

app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase()
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name,
            email: email.toLowerCase(),
            password: hashedPassword
        });

        await newUser.save();

        res.status(201).json({
            message: "Registration successful"
        });

    } catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({
            message: "Registration failed"
        });
    }
});

// -------------------------------
// USER LOGIN
// -------------------------------

app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        res.json({
            message: "Login successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({
            message: "Login failed"
        });
    }
});

// -------------------------------
// ADD PRODUCT
// -------------------------------

app.post("/api/products", async (req, res) => {
    try {
        const { name, price, image, quantity } = req.body;

        if (!name || price == null || quantity == null) {
            return res.status(400).json({
                message: "Product details are required"
            });
        }

        if (Number(price) <= 0 || Number(quantity) < 0) {
            return res.status(400).json({
                message: "Invalid price or quantity"
            });
        }

        const product = new Product({
            name,
            price: Number(price),
            image: image || "",
            quantity: Number(quantity)
        });

        await product.save();

        res.status(201).json({
            message: "Product added successfully",
            product
        });

    } catch (error) {
        console.error("Add product error:", error);
        res.status(500).json({
            message: "Unable to add product"
        });
    }
});

// -------------------------------
// GET ALL PRODUCTS
// -------------------------------

app.get("/api/products", async (req, res) => {
    try {
        const products = await Product.find();
        res.json(products);

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch products"
        });
    }
});

// -------------------------------
// GET SINGLE PRODUCT
// -------------------------------

app.get("/api/products/:id", async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.json(product);

    } catch (error) {
        res.status(400).json({
            message: "Invalid product ID"
        });
    }
});

// -------------------------------
// UPDATE PRODUCT
// -------------------------------

app.put("/api/products/:id", async (req, res) => {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.json({
            message: "Product updated successfully",
            product
        });

    } catch (error) {
        res.status(400).json({
            message: "Unable to update product"
        });
    }
});

// -------------------------------
// DELETE PRODUCT
// -------------------------------

app.delete("/api/products/:id", async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(
            req.params.id
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.json({
            message: "Product deleted successfully"
        });

    } catch (error) {
        res.status(400).json({
            message: "Unable to delete product"
        });
    }
});

// -------------------------------
// PLACE ORDER
// -------------------------------

app.post("/api/orders", async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { items } = req.body;

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Cart is empty"
            });
        }

        let totalAmount = 0;
        const orderItems = [];

        await session.withTransaction(async () => {
            for (const item of items) {
                const quantity = Number(item.quantity);

                if (!item.productId ||
                    !Number.isInteger(quantity) ||
                    quantity <= 0) {
                    throw new Error("Invalid order item");
                }

                const product = await Product.findById(
                    item.productId
                ).session(session);

                if (!product) {
                    throw new Error("Product not found");
                }

                if (product.quantity < quantity) {
                    throw new Error(
                        "Insufficient stock for " + product.name
                    );
                }

                product.quantity -= quantity;
                await product.save({ session });

                totalAmount += product.price * quantity;

                orderItems.push({
                    productId: product._id,
                    name: product.name,
                    price: product.price,
                    quantity: quantity
                });
            }

            const newOrder = new Order({
                items: orderItems,
                totalAmount: totalAmount
            });

            await newOrder.save({ session });
        });

        res.status(201).json({
            message: "Order placed successfully",
            totalAmount
        });

    } catch (error) {
        console.error("Order error:", error);

        res.status(400).json({
            message: error.message || "Unable to place order"
        });

    } finally {
        await session.endSession();
    }
});

// -------------------------------
// GET ALL ORDERS
// -------------------------------

app.get("/api/orders", async (req, res) => {
    try {
        const orders = await Order.find().sort({
            createdAt: -1
        });

        res.json(orders);

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch orders"
        });
    }
});

// -------------------------------
// SERVER AND DATABASE CONNECTION
// -------------------------------

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully!");

        app.listen(PORT, () => {
            console.log(
                `ShopEase Server Running at http://localhost:${PORT}`
            );
        });
    })
    .catch((error) => {
        console.error("MongoDB Connection Failed:", error);
    });
