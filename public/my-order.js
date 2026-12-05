
async function loadMyOrders() {
    const container = document.getElementById("orders-container");
    const message = document.getElementById("order-message");

    container.innerHTML = "";
    message.textContent = "Loading orders...";

    try {
        const response = await fetch("/api/orders");

        if (!response.ok) {
            throw new Error("Unable to fetch orders");
        }

        const orders = await response.json();

        if (!Array.isArray(orders) || orders.length === 0) {
            message.textContent = "No orders found.";
            return;
        }

        message.textContent = "Total Orders: " + orders.length;

        orders.forEach((order, index) => {
            const card = document.createElement("div");
            card.className = "order-card";

            const heading = document.createElement("h3");
            heading.textContent = "Order " + (index + 1);

            const orderId = document.createElement("p");
            orderId.textContent = "Order ID: " + order._id;

            const products = document.createElement("p");
            const productNames = (order.items || []).map(item =>
                item.name || item.productName || "Product"
            );
            products.textContent = "Products: " + productNames.join(", ");

            const quantity = document.createElement("p");
            quantity.textContent = "Quantity: " +
                (order.items || []).map(item => item.quantity).join(", ");

            const total = document.createElement("p");
            total.textContent = "Total Amount: ₹" + order.totalAmount;

            const status = document.createElement("p");
            status.textContent = "Status: " + (order.status || "Placed");

            const date = document.createElement("p");
            date.textContent = "Order Date: " +
                (order.createdAt
                    ? new Date(order.createdAt).toLocaleString()
                    : "Not available");

            card.append(
                heading,
                orderId,
                products,
                quantity,
                total,
                status,
                date
            );

            container.appendChild(card);
        });

    } catch (error) {
        console.error(error);
        message.textContent = "Error loading orders. Please try again.";
    }
}

document.addEventListener("DOMContentLoaded", loadMyOrders);
