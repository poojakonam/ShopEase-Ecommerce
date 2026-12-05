
// LOAD ALL ORDERS
async function loadOrders() {
    const ordersList = document.getElementById("orders-list");
    const orderCount = document.getElementById("order-count");
    const errorMessage = document.getElementById("error-message");

    ordersList.innerHTML = "";
    orderCount.textContent = "Loading orders...";
    errorMessage.textContent = "";

    try {
        const response = await fetch("/api/orders");

        if (!response.ok) {
            throw new Error("Unable to fetch orders");
        }

        const orders = await response.json();

        orderCount.textContent = "Total Orders: " + orders.length;

        if (orders.length === 0) {
            ordersList.innerHTML = `
                <tr>
                    <td colspan="6">No orders found.</td>
                </tr>
            `;
            return;
        }

        orders.forEach(order => {
            const row = document.createElement("tr");

            const productNames = order.items
                .map(item => item.name)
                .join(", ");

            const quantities = order.items
                .map(item => item.quantity)
                .join(", ");

            const orderDate = order.createdAt
                ? new Date(order.createdAt).toLocaleString()
                : "Not available";

            const values = [
                order._id,
                productNames,
                quantities,
                "₹" + order.totalAmount,
                order.status || "Placed",
                orderDate
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            // Click row to view full order details
            row.style.cursor = "pointer";
            row.title = "Click to view order details";

            row.addEventListener("click", function () {
                viewOrderDetails(order);
            });

            ordersList.appendChild(row);
        });

    } catch (error) {
        orderCount.textContent = "Unable to load orders.";
        errorMessage.textContent = error.message;

        ordersList.innerHTML = `
            <tr>
                <td colspan="6">Error loading orders.</td>
            </tr>
        `;

        console.error("Orders Error:", error);
    }
}

// VIEW ORDER DETAILS
function viewOrderDetails(order) {
    let modal = document.getElementById("order-details-modal");

    if (!modal) {
        modal = document.createElement("div");
        modal.id = "order-details-modal";

        modal.style.cssText = `
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.7);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
            padding: 20px;
        `;

        document.body.appendChild(modal);
    }

    const productRows = order.items.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>₹${Number(item.price).toLocaleString("en-IN")}</td>
            <td>${Number(item.quantity)}</td>
            <td>₹${(Number(item.price) * Number(item.quantity))
            .toLocaleString("en-IN")}</td>
        </tr>
    `).join("");

    modal.innerHTML = `
        <div style="
            background:white;
            padding:25px;
            border-radius:10px;
            width:100%;
            max-width:650px;
            max-height:85vh;
            overflow:auto;
        ">
            <h2>Order Details</h2>

            <p><b>Order ID:</b> ${escapeHTML(order._id)}</p>
            <p><b>Status:</b> ${escapeHTML(order.status || "Placed")}</p>
            <p><b>Order Date:</b> ${order.createdAt
            ? new Date(order.createdAt).toLocaleString()
            : "Not available"
        }</p>

            <h3>Products</h3>

            <table border="1" cellpadding="10"
                cellspacing="0" width="100%">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Price</th>
                        <th>Quantity</th>
                        <th>Subtotal</th>
                    </tr>
                </thead>
                <tbody>
                    ${productRows}
                </tbody>
            </table>

            <h3>
                Total Amount: ₹${Number(order.totalAmount)
            .toLocaleString("en-IN")}
            </h3>

            <button id="close-order-details"
                style="
                    background:#111827;
                    color:white;
                    padding:10px 20px;
                    border:none;
                    border-radius:5px;
                    cursor:pointer;
                ">
                Close
            </button>
        </div>
    `;

    document.getElementById("close-order-details")
        .addEventListener("click", function () {
            modal.remove();
        });

    modal.addEventListener("click", function (event) {
        if (event.target === modal) {
            modal.remove();
        }
    });
}

// SAFELY DISPLAY TEXT IN HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[char];
    });
}

// LOAD ORDERS WHEN PAGE OPENS
document.addEventListener("DOMContentLoaded", function () {
    loadOrders();
});
