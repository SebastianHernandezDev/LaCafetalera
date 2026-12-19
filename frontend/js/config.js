/*
 * Configuracion global del frontend.
 * Es el UNICO archivo que se debe editar al desplegar: cambie PROD_API_URL por la URL publica del backend.
 */
(function () {
  const PROD_API_URL = "https://lacafetalera-api.onrender.com";
  const LOCAL_API_URL = "http://localhost:8080";

  const host = window.location.hostname;
  const esLocal = host === "localhost" || host === "127.0.0.1" || host === "" || host.endsWith(".local");

  window.APP_CONFIG = Object.freeze({
    // Permite forzar otra URL sin tocar codigo: localStorage.setItem("apiUrlOverride", "https://...")
    API_URL: (localStorage.getItem("apiUrlOverride") || (esLocal ? LOCAL_API_URL : PROD_API_URL)).replace(/\/+$/, ""),

    // Numero de WhatsApp (formato internacional, sin +) al que se envia el pedido tras generar la factura.
    // Vacio = la compra finaliza en la pagina sin abrir WhatsApp (recomendado para el demo publico).
    WHATSAPP_NUMBER: "",

    IVA: 0.19,
    LOGIN_PATH: "/frontend/pages/LoginRegistro/components/Login/login.html",
    DASHBOARD_PATH: "/frontend/pages/dashboardAdmin/components/dashboard.html",
    HOME_PATH: "/index.html",
    PLACEHOLDER_IMG: "/frontend/components/assets-global/img/logo.png"
  });
})();
