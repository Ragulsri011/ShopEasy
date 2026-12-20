const signupForm = document.querySelector("#signupForm");
if (signupForm) {
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const notice = document.querySelector("#signupNotice") || document.querySelector("#formNotice");
    const button = signupForm.querySelector('button[type="submit"]');
    const password = document.querySelector("#spass").value;
    const confirmPassword = document.querySelector("#confirmPass").value;
    if (password !== confirmPassword) { notice.textContent = "Passwords do not match."; return; }
    const body = {
      name: document.querySelector("#sname").value.trim(),
      email: document.querySelector("#semail").value.trim().toLowerCase(),
      phone: document.querySelector("#sphone")?.value.trim() || "",
      password,
      confirmPassword,
    };
    button.disabled = true;
    button.textContent = "Creating account…";
    notice.textContent = "";
    try {
      await window.shopApi.post("/auth/register", body);
      window.location.href = "./#home";
    } catch (error) {
      notice.textContent = window.shopApiErrorMessage(error);
    } finally {
      button.disabled = false;
      button.textContent = "Sign Up →";
    }
  });
}
