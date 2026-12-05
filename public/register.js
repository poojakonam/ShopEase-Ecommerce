
const registerForm = document.getElementById("registerForm");
const message = document.getElementById("register-message");

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        const response = await fetch("/api/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                email,
                password
            })
        });

        const data = await response.json();

        message.textContent = data.message;

        if (response.ok) {
            message.style.color = "green";
            registerForm.reset();

            setTimeout(function () {
                window.location.href = "login.html";
            }, 1500);
        } else {
            message.style.color = "red";
        }

    } catch (error) {
        console.error("Registration error:", error);
        message.textContent = "Server error. Please try again.";
        message.style.color = "red";
    }
});
