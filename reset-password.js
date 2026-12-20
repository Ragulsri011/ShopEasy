const resetForm = document.querySelector("#resetForm");
const resetParams = new URLSearchParams(window.location.hash.slice(1));
resetForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const notice = document.querySelector("#resetNotice");
  const button = resetForm.querySelector("button[type='submit']");
  const password = document.querySelector("#newPassword").value;
  const confirmPassword = document.querySelector("#confirmPassword").value;
  if (password !== confirmPassword) { notice.textContent = "Passwords do not match."; return; }
  if (!resetParams.get("email") || !resetParams.get("token")) {
    notice.textContent = "This password reset link is incomplete. Request a new link from the login page.";
    return;
  }
  button.disabled = true;
  button.textContent = "Updating password…";
  try {
    const { data } = await window.shopApi.post("/auth/reset-password", {
      email: resetParams.get("email"),
      token: resetParams.get("token"),
      password,
      confirmPassword,
    });
    notice.textContent = data.message;
    resetForm.reset();
  } catch (error) {
    notice.textContent = window.shopApiErrorMessage(error);
  } finally {
    button.disabled = false;
    button.textContent = "Reset password →";
  }
});
