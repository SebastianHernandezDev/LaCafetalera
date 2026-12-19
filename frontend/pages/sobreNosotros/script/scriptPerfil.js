function AdminPanel() {
  // Logica centralizada en /frontend/js/api.js
  Auth.renderSessionButton();
}

// ============================
// FUNCIONALIDAD ADICIONAL
// ============================

document.addEventListener("DOMContentLoaded", () => {
  AdminPanel();

  const usuarioActivo = Auth.getUser();
  const btnLogin = document.getElementById("btnLogin");
  const btnPerfil = document.getElementById("btnPerfil");
  const perfilModal = document.getElementById("perfilModal");
  const btnLogout = document.getElementById("btnLogout");
  const nombreUsuario = document.getElementById("nombreUsuario");
  const correoUsuario = document.getElementById("correoUsuario");
  const rolUsuario = document.getElementById("rolUsuario");

  if (!usuarioActivo) {
    if (btnLogin) btnLogin.classList.remove("d-none");
  } else {
    if (btnPerfil) btnPerfil.classList.remove("d-none");

    if (usuarioActivo.rol === "admin") {
      nombreUsuario.textContent = "Administrador";
      correoUsuario.textContent = usuarioActivo.correo;
      rolUsuario.textContent = `Rol: ${usuarioActivo.rol}`;
    } else {
      const datosUsuario = Auth.getUser();
      if (datosUsuario) {
        nombreUsuario.textContent = `${datosUsuario.nombre || ""} ${datosUsuario.apellido || ""}`;
        correoUsuario.textContent = datosUsuario.correo;
        rolUsuario.textContent = `Rol: ${usuarioActivo.rol}`;
      }
    }

    if (btnPerfil && perfilModal) {
      btnPerfil.addEventListener("click", () => {
        perfilModal.style.display = perfilModal.style.display === "none" ? "block" : "none";
      });

      window.addEventListener("click", (e) => {
        if (!perfilModal.contains(e.target) && e.target !== btnPerfil) {
          perfilModal.style.display = "none";
        }
      });
    }

    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        Auth.logout();
      });
    }
  }

  // ============================
  // Scroll Reveal Animations
  // ============================
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animate');
      }
    });
  }, observerOptions);

  document.querySelectorAll('.team-card').forEach(card => {
    observer.observe(card);
  });

  // Scroll suave a enlaces internos
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute("href"));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
});
