document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("LoginForm");
  const inputCorreo = document.getElementById("correo");
  const inputPassword = document.getElementById("password");
  const btnLogin = document.getElementById("btnLogin");

  // Si ya hay sesion activa no tiene sentido mostrar el login.
  if (Auth.isLoggedIn()) {
    window.location.href = Auth.isAdmin() ? APP_CONFIG.DASHBOARD_PATH : APP_CONFIG.HOME_PATH;
    return;
  }

  async function iniciarSesion(email, contrasena) {
    btnLogin.disabled = true;
    btnLogin.textContent = "Ingresando...";
    try {
      const data = await Api.post("/auth/login", { email, contrasena }, { auth: false });
      Auth.save(data);

      await Swal.fire({
        icon: "success",
        title: data.rol === "admin" ? "Bienvenido, administrador" : `Bienvenido, ${data.nombre}`,
        text: data.rol === "admin" ? "Accediendo al panel administrativo..." : "Redirigiendo al catalogo...",
        timer: 1500,
        showConfirmButton: false
      });

      window.location.href = data.rol === "admin"
        ? APP_CONFIG.DASHBOARD_PATH
        : "/frontend/pages/catalogo/components/catalogo.html";
    } catch (error) {
      Swal.fire({ icon: "error", title: "No fue posible iniciar sesion", text: error.message });
    } finally {
      btnLogin.disabled = false;
      btnLogin.textContent = "Ingresar";
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = inputCorreo.value.trim();
    const contrasena = inputPassword.value;
    if (!email || !contrasena) {
      Swal.fire({ icon: "warning", title: "Datos incompletos", text: "Ingresa tu correo y contrasena." });
      return;
    }
    iniciarSesion(email, contrasena);
  });

  document.querySelectorAll(".demo-login").forEach(btn => {
    btn.addEventListener("click", () => {
      inputCorreo.value = btn.dataset.email;
      inputPassword.value = btn.dataset.pass;
      iniciarSesion(btn.dataset.email, btn.dataset.pass);
    });
  });

  document.getElementById("togglePassword").addEventListener("click", function () {
    const icon = this.querySelector("i");
    const visible = inputPassword.type === "text";
    inputPassword.type = visible ? "password" : "text";
    icon.classList.toggle("bi-eye", visible);
    icon.classList.toggle("bi-eye-slash", !visible);
  });
});
