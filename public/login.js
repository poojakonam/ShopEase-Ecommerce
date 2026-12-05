
const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("login-message");

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            message.textContent = "Login successful!";
            message.style.color = "green";

            localStorage.setItem("loggedInUser", JSON.stringify(data.user));

            setTimeout(() => {
                window.location.href = "index.html";
            }, 1000);
        } else {
            message.textContent = data.message || "Login failed!";
            message.style.color = "red";
        }
    } catch (error) {
        console.error("Login error:", error);
        message.textContent = "Server error. Please try again.";
        message.style.color = "red";
    }
});
