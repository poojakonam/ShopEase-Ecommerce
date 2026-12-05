
// =====================================
// GET PRODUCT ID FROM URL
// =====================================

const params = new URLSearchParams(window.location.search);
const productId = params.get("id");


// =====================================
// LOAD PRODUCT DETAILS FROM MONGODB
// =====================================

async function loadProductDetails() {

    const container = document.getElementById("product-details");

    if (!productId || productId === "YOUR_PRODUCT_ID") {
        container.textContent = "Invalid Product ID.";
        return;
    }

    try {

        const response = await fetch(
            `/api/products/${encodeURIComponent(productId)}`
        );

        const product = await response.json();

        if (!response.ok) {
            throw new Error(product.message || "Product not found");
        }

        displayProductDetails(product);

    } catch (error) {

        console.error("Product Details Error:", error);

        container.textContent = error.message;
    }
}


// =====================================
// DISPLAY PRODUCT DETAILS
// =====================================

function displayProductDetails(product) {

    const container = document.getElementById("product-details");

    container.innerHTML = "";

    // Product Image
    const image = document.createElement("img");

    image.src = product.image || "";
    image.alt = product.name;
    image.style.width = "250px";
    image.style.maxWidth = "100%";

    image.onerror = function () {
        this.style.display = "none";
    };


    // Product Name
    const name = document.createElement("h2");

    name.textContent = product.name;


    // Product Price
    const price = document.createElement("h3");

    price.textContent = "Price: ₹" + product.price;


    // Available Stock
    const stock = document.createElement("p");

    stock.textContent = "Available Stock: " + product.quantity;


    // Product Description
    const description = document.createElement("p");

    description.textContent =
        product.description || "No description available.";


    // Add to Cart Button
    const button = document.createElement("button");

    button.textContent = "Add to Cart";

    button.disabled = Number(product.quantity) <= 0;

    button.addEventListener("click", function () {

        addProductToCart(product);

    });


    // Append All Elements
    container.append(
        image,
        name,
        price,
        stock,
        description,
        button
    );
}


// =====================================
// ADD PRODUCT TO CART
// =====================================

function addProductToCart(product) {

    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    const productId = String(product._id);

    const existingItem = cart.find(
        item => String(item.id) === productId
    );


    // Check Stock
    if (Number(product.quantity) <= 0) {

        alert("Product is out of stock!");

        return;
    }


    if (existingItem) {

        if (existingItem.quantity >= Number(product.quantity)) {

            alert("Available stock limit reached!");

            return;
        }

        existingItem.quantity++;

    } else {

        cart.push({

            id: productId,
            name: product.name,
            price: Number(product.price),
            image: product.image || "",
            quantity: 1

        });

    }


    // Save Cart
    localStorage.setItem("cart", JSON.stringify(cart));

    alert("Product added to cart successfully!");

    // Return to Homepage
    window.location.href = "index.html";
}


// =====================================
// PAGE LOAD
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    loadProductDetails();

});
