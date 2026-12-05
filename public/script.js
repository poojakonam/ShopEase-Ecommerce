
// =====================================
// GLOBAL VARIABLES
// =====================================

let products = [];
let cart = JSON.parse(localStorage.getItem("cart")) || [];


// =====================================
// SAVE CART IN LOCAL STORAGE
// =====================================

function saveCart() {
    localStorage.setItem("cart", JSON.stringify(cart));
}


// =====================================
// LOAD PRODUCTS FROM MONGODB
// =====================================

async function loadProducts() {
    try {
        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error("Unable to load products");
        }

        const data = await response.json();

        products = data.map(product => ({
            ...product,
            id: product._id
        }));

        // Remove cart items whose products no longer exist
        cart = cart.filter(item =>
            products.some(product => product.id === item.id)
        );

        saveCart();

        showProducts();
        displayCart();

    } catch (error) {
        console.error("Product loading error:", error);

        const productList = document.getElementById("product-list");

        if (productList) {
            productList.textContent = "Unable to load products.";
        }
    }
}


// =====================================
// DISPLAY PRODUCTS
// =====================================

function showProducts() {
    const productList = document.getElementById("product-list");

    if (!productList) return;

    productList.innerHTML = "";

    if (products.length === 0) {
        productList.textContent = "No products available.";
        return;
    }

    products.forEach(product => {
        const card = document.createElement("div");
        card.className = "product-card";

        const image = document.createElement("img");
        image.className = "product-image";
        image.alt = product.name;
        image.src = product.image || "";

        image.onerror = function () {
            this.style.display = "none";
        };

        const name = document.createElement("h3");
        name.textContent = product.name;

        const price = document.createElement("p");
        price.textContent = "Price: ₹" + product.price;

        const stock = document.createElement("p");
        stock.textContent = "Available: " + product.quantity;

        const button = document.createElement("button");
        button.textContent = "Add to Cart";

        button.disabled = Number(product.quantity) <= 0;

        button.addEventListener("click", function () {
            addToCart(product.id);
        });

        card.append(image, name, price, stock, button);

        // Open Product Details page when product name is clicked
        name.style.cursor = "pointer";

        name.addEventListener("click", function () {
            window.location.href =
                "product-details.html?id=" +
                encodeURIComponent(product.id);
        });

        productList.appendChild(card);
    });
}


// =====================================
// ADD PRODUCT TO CART
// =====================================

function addToCart(productId) {
    const product = products.find(item => item.id === productId);

    if (!product) return;

    if (Number(product.quantity) <= 0) {
        alert("Product is out of stock!");
        return;
    }

    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) {
        if (existingItem.quantity >= Number(product.quantity)) {
            alert("Available stock limit reached!");
            return;
        }

        existingItem.quantity++;

    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            image: product.image || "",
            quantity: 1
        });
    }

    saveCart();
    displayCart();
}


// =====================================
// DISPLAY CART
// =====================================

function displayCart() {
    const cartItems = document.getElementById("cart-items");
    const cartTotal = document.getElementById("cart-total");

    if (!cartItems || !cartTotal) return;

    cartItems.innerHTML = "";

    let total = 0;

    if (cart.length === 0) {
        cartItems.textContent = "Your cart is empty.";
        cartTotal.textContent = "Total: ₹0";
        return;
    }

    cart.forEach(item => {
        total += Number(item.price) * item.quantity;

        const cartItem = document.createElement("div");
        cartItem.className = "cart-item";

        const name = document.createElement("h3");
        name.textContent = item.name;

        const price = document.createElement("p");
        price.textContent = "Price: ₹" + item.price;

        const quantity = document.createElement("p");
        quantity.textContent = "Quantity: " + item.quantity;

        const minusButton = document.createElement("button");
        minusButton.textContent = "-";

        minusButton.onclick = function () {
            changeQuantity(item.id, -1);
        };

        const plusButton = document.createElement("button");
        plusButton.textContent = "+";

        plusButton.onclick = function () {
            changeQuantity(item.id, 1);
        };

        const removeButton = document.createElement("button");
        removeButton.textContent = "Remove";

        removeButton.onclick = function () {
            removeFromCart(item.id);
        };

        cartItem.append(
            name,
            price,
            quantity,
            minusButton,
            plusButton,
            removeButton
        );

        cartItems.appendChild(cartItem);
    });

    cartTotal.textContent = "Total: ₹" + total;
}


// =====================================
// CHANGE PRODUCT QUANTITY
// =====================================

function changeQuantity(productId, amount) {
    const item = cart.find(product => product.id === productId);
    const product = products.find(product => product.id === productId);

    if (!item || !product) return;

    const newQuantity = item.quantity + amount;

    if (newQuantity > Number(product.quantity)) {
        alert("Available stock limit reached!");
        return;
    }

    if (newQuantity <= 0) {
        removeFromCart(productId);
        return;
    }

    item.quantity = newQuantity;

    saveCart();
    displayCart();
}


// =====================================
// REMOVE PRODUCT FROM CART
// =====================================

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);

    saveCart();
    displayCart();
}


// =====================================
// PLACE ORDER AND SAVE IN MONGODB
// =====================================

async function placeOrder() {
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    try {
        const orderItems = cart.map(item => ({
            productId: item.id,
            quantity: item.quantity
        }));

        const response = await fetch("/api/orders", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                items: orderItems
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Order failed");
        }

        alert("Order placed successfully!");

        // Clear cart after successful order
        cart = [];

        saveCart();
        displayCart();

        // Refresh products to show updated stock
        await loadProducts();

        const orderMessage = document.getElementById("order-message");

        if (orderMessage) {
            orderMessage.textContent =
                "Order placed successfully!";
        }

    } catch (error) {
        console.error("Order error:", error);
        alert(error.message);
    }
}


// =====================================
// PAGE LOAD
// =====================================

document.addEventListener("DOMContentLoaded", function () {
    loadProducts();
    displayCart();
});
