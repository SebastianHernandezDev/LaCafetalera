/*
 * Cliente HTTP y utilidades de sesion compartidas por todas las paginas.
 * Requiere que config.js se cargue antes.
 */
(function () {
  const CFG = window.APP_CONFIG;
  const TOKEN_KEY = "token";
  const USER_KEY = "usuarioActivo";

  // ---------------- Sesion ----------------
  function decodePayload(token) {
    try {
      const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(decodeURIComponent(escape(atob(base64))));
    } catch (e) {
      return null;
    }
  }

  const Auth = {
    getToken() {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) return null;
      const payload = decodePayload(token);
      // Token corrupto o expirado: se limpia la sesion local.
      if (!payload || (payload.exp && payload.exp * 1000 <= Date.now())) {
        Auth.clear();
        return null;
      }
      return token;
    },

    getUser() {
      if (!Auth.getToken()) return null;
      try {
        return JSON.parse(localStorage.getItem(USER_KEY));
      } catch (e) {
        return null;
      }
    },

    isLoggedIn() {
      return Auth.getUser() !== null;
    },

    isAdmin() {
      const u = Auth.getUser();
      return !!u && String(u.rol).toLowerCase() === "admin";
    },

    save(authResponse) {
      localStorage.setItem(TOKEN_KEY, authResponse.token);
      localStorage.setItem(USER_KEY, JSON.stringify({
        correo: authResponse.correo,
        rol: authResponse.rol,
        nombre: authResponse.nombre,
        apellido: authResponse.apellido,
        telefono: authResponse.telefono
      }));
    },

    clear() {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    },

    logout(redirect = CFG.HOME_PATH) {
      Auth.clear();
      localStorage.removeItem("cart");
      localStorage.removeItem("pedidoId");
      window.location.href = redirect;
    },

    redirectToLogin() {
      window.location.href = CFG.LOGIN_PATH;
    },

    /** Protege una pagina: redirige si no hay sesion o si se exige rol admin y no lo tiene. */
    requireAuth({ admin = false } = {}) {
      if (!Auth.isLoggedIn()) {
        Auth.redirectToLogin();
        return false;
      }
      if (admin && !Auth.isAdmin()) {
        window.location.href = CFG.HOME_PATH;
        return false;
      }
      return true;
    },

    /** Configura el boton #botonSesion del navbar segun el estado de la sesion. */
    renderSessionButton() {
      const boton = document.getElementById("botonSesion");
      if (!boton) return;
      const usuario = Auth.getUser();

      if (!usuario) {
        boton.setAttribute("href", CFG.LOGIN_PATH);
        boton.innerHTML = `<i class="bi bi-person-fill me-2"></i><strong>Iniciar sesion</strong>`;
        boton.onclick = null;
        return;
      }

      if (Auth.isAdmin()) {
        boton.setAttribute("href", CFG.DASHBOARD_PATH);
        boton.innerHTML = `<i class="bi bi-speedometer2 me-2"></i><strong>Panel admin</strong>`;
        boton.onclick = null;
        return;
      }

      boton.setAttribute("href", "#");
      boton.innerHTML = `<i class="bi bi-box-arrow-right me-2"></i><strong>Cerrar sesion</strong>`;
      boton.onclick = function (e) {
        e.preventDefault();
        confirmLogout();
      };
    }
  };

  function confirmLogout() {
    if (window.Swal) {
      Swal.fire({
        title: "Deseas cerrar sesion?",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Si, cerrar sesion",
        cancelButtonText: "Cancelar"
      }).then(r => { if (r.isConfirmed) Auth.logout(); });
    } else if (window.confirm("Deseas cerrar sesion?")) {
      Auth.logout();
    }
  }

  // ---------------- HTTP ----------------
  class ApiError extends Error {
    constructor(status, message, details) {
      super(message);
      this.status = status;
      this.details = details || {};
    }
  }

  /**
   * Envia una peticion a la API. Agrega el token si existe, serializa JSON y traduce errores.
   * Un 401 en una peticion autenticada cierra la sesion y redirige al login.
   */
  async function request(path, { method = "GET", body, auth = true } = {}) {
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";

    const token = auth ? Auth.getToken() : null;
    if (token) headers.Authorization = `Bearer ${token}`;

    let response;
    try {
      response = await fetch(`${CFG.API_URL}${path.startsWith("/") ? path : "/" + path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
    } catch (networkError) {
      throw new ApiError(0, "No fue posible conectar con el servidor. Si es la primera visita, "
        + "el backend puede tardar hasta un minuto en iniciar; intente de nuevo.");
    }

    if (response.status === 204) return null;

    const text = await response.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch (e) { data = text; }
    }

    if (!response.ok) {
      if (response.status === 401 && token) {
        Auth.clear();
        if (window.Swal) {
          await Swal.fire({ icon: "info", title: "Sesion expirada", text: "Inicia sesion nuevamente.", timer: 2000, showConfirmButton: false });
        }
        Auth.redirectToLogin();
      }
      const message = (data && data.mensaje) || `Error ${response.status}`;
      throw new ApiError(response.status, message, data && data.detalles);
    }

    return data;
  }

  const Api = {
    get: (path, opts) => request(path, { ...opts, method: "GET" }),
    post: (path, body, opts) => request(path, { ...opts, method: "POST", body }),
    put: (path, body, opts) => request(path, { ...opts, method: "PUT", body }),
    del: (path, opts) => request(path, { ...opts, method: "DELETE" }),
    ApiError
  };

  // ---------------- Utilidades ----------------
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCOP(value) {
    return Number(value || 0).toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
  }

  /** Solo permite imagenes servidas por la app, https o data URL; evita javascript: y similares. */
  function safeImageUrl(url) {
    const value = String(url || "").trim();
    if (/^(https?:\/\/|\/|\.\.?\/|data:image\/)/i.test(value)) return value;
    return CFG.PLACEHOLDER_IMG;
  }

  window.Auth = Auth;
  window.Api = Api;
  window.escapeHtml = escapeHtml;
  window.formatCOP = formatCOP;
  window.safeImageUrl = safeImageUrl;

  document.addEventListener("DOMContentLoaded", () => Auth.renderSessionButton());
})();
