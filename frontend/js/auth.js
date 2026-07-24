let isLoginMode = true;

const form = document.getElementById("auth-form");
const errorMsg = document.getElementById("auth-error");
const submitBtn = document.getElementById("auth-submit-btn");
const toggleLink = document.getElementById("auth-toggle-link");
const toggleText = document.getElementById("auth-toggle-text");
const subtitle = document.getElementById("auth-subtitle");
const confirmWrap = document.getElementById("confirm-password-wrap");
const confirmInput = document.getElementById("auth-confirm-password");

toggleLink.addEventListener("click", (event) => {
    event.preventDefault();
    isLoginMode = !isLoginMode;
    errorMsg.classList.add("hidden");

    if (isLoginMode) {
        document.getElementById("auth-submit-label").textContent = "Log In";
        toggleText.textContent = "New here?";
        toggleLink.textContent = "Create an account";
        subtitle.textContent = "Log in to continue to your account";
        confirmWrap.classList.add("hidden");
        confirmInput.required = false;
    } else {
        document.getElementById("auth-submit-label").textContent = "Create Account";
        toggleText.textContent = "Already have an account?";
        toggleLink.textContent = "Log in";
        subtitle.textContent = "Create an account to get started";
        confirmWrap.classList.remove("hidden");
        confirmInput.required = true;
    }
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorMsg.classList.add("hidden");

    const name = document.getElementById("auth-name").value.trim();
    const password = document.getElementById("auth-password").value;

    if (!isLoginMode) {
        const confirmPassword = confirmInput.value;
        if (password !== confirmPassword) {
            errorMsg.textContent = "Passwords don't match.";
            errorMsg.classList.remove("hidden");
            return;
        }
    }

    const endpoint = isLoginMode ? "/auth/login" : "/auth/register";

    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, password })
        });

        if (!response.ok) {
            const errorData = await response.json();
            errorMsg.textContent = errorData.detail || "Something went wrong.";
            errorMsg.classList.remove("hidden");
            return;
        }

        const user = await response.json();
        localStorage.setItem("attendance_user_id", user.user_id);
        localStorage.setItem("attendance_user_name", user.name);
        window.location.href = "index.html";

    } catch (err) {
        errorMsg.textContent = "Could not reach the server. Is it running?";
        errorMsg.classList.remove("hidden");
    }
});

