const loginForm = document.querySelector("#loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const notice = document.querySelector("#loginNotice") || document.querySelector("#formNotice");
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = "Signing in…";
    notice.textContent = "";
    try {
      await window.shopApi.post("/auth/login", {
        email: document.querySelector("#userEmail").value.trim().toLowerCase(),
        password: document.querySelector("#userPass").value,
        rememberMe: Boolean(document.querySelector("#rememberMe")?.checked),
      });
      window.location.href = "./home.html";
    } catch (error) {
      notice.textContent = window.shopApiErrorMessage(error);
    } finally {
      button.disabled = false;
      button.textContent = "Login →";
    }
  });

  document.querySelector("#forgotLink")?.addEventListener("click", async (event) => {
    event.preventDefault();
    const email = document.querySelector("#userEmail").value.trim().toLowerCase();
    const notice = document.querySelector("#loginNotice") || document.querySelector("#formNotice");
    if (!email) { notice.textContent = "Enter your email address first, then choose Forgot password?"; return; }
    try {
      const { data } = await window.shopApi.post("/auth/forgot-password", { email });
      notice.textContent = data.message;
    } catch (error) {
      notice.textContent = window.shopApiErrorMessage(error);
    }
  });

  document.querySelector("#googleButton")?.addEventListener("click", () => {
    (document.querySelector("#loginNotice") || document.querySelector("#formNotice")).textContent = "Google sign in is not configured for this project.";
  });
}
