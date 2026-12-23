<div align="center">

# La Cafetalera - Frontend

**Cliente web del e-commerce La Cafetalera: catalogo de cafe colombiano de origen, carrito, pedidos, facturacion y panel de administracion.**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2020-F7DF1E?logo=javascript&logoColor=black)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white)

[Demo](https://lacafetalera.vercel.app) | [Backend](https://github.com/SebastianHernandezDev/LaCafetaleraBackend) | [Funcionalidades](#funcionalidades) | [Ejecucion local](#ejecucion-local) | [Despliegue](#despliegue)

</div>

---

## Descripcion

La Cafetalera es un e-commerce para productores colombianos de cafe que buscan vender directamente al consumidor con una marca de origen propia. Este repositorio contiene el cliente web: un sitio estatico de varias paginas construido con HTML, CSS, JavaScript sin frameworks y Bootstrap, que consume la [API REST de La Cafetalera](https://github.com/SebastianHernandezDev/LaCafetaleraBackend).

La documentacion completa de la arquitectura, la API, la seguridad y el despliegue se encuentra en el repositorio del backend.

## Demo

| Recurso | URL |
|---|---|
| Aplicacion web | [https://lacafetalera.vercel.app](https://lacafetalera.vercel.app) |
| API y Swagger UI | [https://lacafetalera-api.onrender.com/swagger-ui.html](https://lacafetalera-api.onrender.com/swagger-ui.html) |

| Rol | Correo | Contrasena |
|---|---|---|
| Administrador | `admin@lacafetalera.com` | `Admin123*` |
| Cliente | `cliente@lacafetalera.com` | `Cliente123*` |

La pagina de inicio de sesion incluye accesos directos para ambas cuentas. Las compras son simuladas: no se procesa ningun pago.

> La API corre en un plan gratuito que se suspende con la inactividad; la primera carga del catalogo puede tardar hasta un minuto.

---

## Funcionalidades

| Area | Descripcion |
|---|---|
| Inicio | Pagina de presentacion de la marca con carrusel de productos y video. |
| Catalogo | Productos cargados desde la API, busqueda por nombre sin tildes, indicador de stock y productos agotados. |
| Carrito | Panel lateral y pagina completa; cantidades limitadas al stock disponible; persistencia en `localStorage`. |
| Pedido | Confirmacion en una sola peticion a la API, que valida stock y calcula el total. |
| Factura | Generada a partir del pedido almacenado en el servidor, con IVA incluido y descarga en PDF. |
| Cuenta | Registro con validacion en tiempo real e inicio de sesion con JWT; cierre de sesion automatico al expirar el token. |
| Administracion | Gestion de categorias y productos (con imagen), resumen de inventario y listado de pedidos con cancelacion. |
| Nosotros y contacto | Historia de la marca, equipo y formulario de contacto (Formspree). |

---

## Arquitectura del cliente

```mermaid
flowchart TB
    subgraph Paginas
        IDX[index.html]
        CAT[catalogo.html]
        CAR[carrito.html]
        FAC[factura.html]
        DASH[dashboard.html]
        LOG[login.html / registro.html]
    end
    CFG[frontend/js/config.js<br/>URL de la API y parametros]
    API[frontend/js/api.js<br/>cliente HTTP, sesion, utilidades]
    Paginas --> API
    API --> CFG
    API -->|fetch + Bearer JWT| BE[(API REST)]
    Paginas <--> LS[(localStorage<br/>token, usuario, carrito)]
```

**`frontend/js/config.js`** es el unico archivo que se modifica al desplegar. Detecta si la pagina corre en `localhost` y elige la URL de la API correspondiente.

**`frontend/js/api.js`** centraliza:
- `Api.get / post / put / del`: peticiones con token automatico, manejo de errores con el mensaje del backend y cierre de sesion ante un 401.
- `Auth`: lectura y validacion de expiracion del token, rol, cierre de sesion, proteccion de paginas y boton de sesion del navbar.
- `escapeHtml`, `formatCOP`, `safeImageUrl`: utilidades para renderizar datos de forma segura.

La proteccion de paginas en el navegador es solo de experiencia de usuario; las reglas de acceso reales se aplican en la API.

---

## Estructura

```
LaCafetalera/
  index.html                         Pagina de inicio
  vercel.json                        Encabezados de seguridad para Vercel
  data-base/                         Modelo entidad-relacion y script SQL del diseno inicial
  frontend/
    js/
      config.js                      Configuracion del entorno
      api.js                         Cliente HTTP y sesion
    components/
      assets-global/                 Estilos e imagenes compartidas (navbar, footer, logos)
      components-global/nav/         Fragmentos de navbar y footer
    pages/
      Inicio/                        Scripts y recursos de la portada
      catalogo/
        components/
          catalogo.html, catalogo.js
          carritoFlotante.js         Carrito lateral
          carrito.html, carrito.js   Carrito completo y confirmacion del pedido
          factura/                   Factura y exportacion a PDF
        assets/                      Estilos e imagenes de productos
      dashboardAdmin/                Panel de administracion
      LoginRegistro/                 Inicio de sesion y registro
      sobreNosotros/                 Historia, mision y equipo
      contacto/                      Formulario de contacto
```

---

## Ejecucion local

1. Inicie el backend (ver [instrucciones](https://github.com/SebastianHernandezDev/LaCafetaleraBackend#ejecucion-local)). Por defecto queda en `http://localhost:8080`.
2. Sirva la raiz de este repositorio con un servidor estatico:
   - VS Code con la extension Live Server (puerto 5500), o
   - `npx serve .`, o
   - `python -m http.server 5500`.
3. Abra `http://localhost:5500`.

Abrir los archivos con doble clic (`file://`) no funciona, porque el sitio usa rutas absolutas y peticiones HTTP.

Tambien es posible levantar frontend, API y MySQL juntos con `docker compose up --build` desde el repositorio del backend.

Para apuntar temporalmente a otra API sin modificar codigo, ejecute en la consola del navegador:

```js
localStorage.setItem("apiUrlOverride", "https://otra-api.example.com");
```

---

## Despliegue

El sitio debe servirse desde la raiz de un dominio, ya que usa rutas absolutas (`/frontend/...`).

**Vercel**
1. Edite `frontend/js/config.js` y asigne a `PROD_API_URL` la URL publica del backend.
2. En Vercel, importe el repositorio con framework *Other*, sin comando de build y con la raiz como directorio de salida.
3. Agregue el dominio asignado a la variable `CORS_ALLOWED_ORIGINS` del backend.

**Netlify**: mismo procedimiento, con directorio de publicacion `.` y sin comando de build.

**Parametros opcionales en `config.js`**

| Parametro | Descripcion |
|---|---|
| `PROD_API_URL` | URL del backend en produccion. |
| `WHATSAPP_NUMBER` | Numero en formato internacional sin `+`. Si se define, tras descargar la factura se abre WhatsApp con el resumen del pedido. Vacio por defecto. |
| `IVA` | Tasa usada para desglosar el IVA incluido en la factura. |

---

## Seguridad en el cliente

- Todo contenido proveniente de la API se escapa antes de insertarse en el DOM.
- Las URL de imagenes se filtran para aceptar solo rutas propias, `https` o `data:image`.
- El token se descarta al expirar y ante cualquier respuesta 401.
- No existen credenciales, roles ni datos personales embebidos en el codigo.
- Las imagenes subidas desde el panel se limitan a 1.5 MB.

---

## Equipo y metodologia

La Cafetalera se construyo en equipo durante el bootcamp Full Stack Java de Generation, con metodologia **Scrum**: trabajo en sprints, tablero de tareas, reuniones de seguimiento y revisiones al cierre de cada iteracion. El codigo se integro con Git y GitHub mediante ramas y fusiones.

| Integrante | GitHub |
|---|---|
| Sebastian Hernandez | [SebastianHernandezDev](https://github.com/SebastianHernandezDev) |
| Miguel Simbaqueba | [Ukpercival](https://github.com/Ukpercival) |
| Paula Ramos | [PaulaRamosof](https://github.com/PaulaRamosof) |
| Natalia Guzman | [NatGuzB](https://github.com/NatGuzB) |
| Juan Gonzalez | [Juan011599](https://github.com/Juan011599) |

Despues del bootcamp, Sebastian Hernandez reestructuro el proyecto para dejarlo listo como demo publica: seguridad JWT con roles, compra transaccional con control de stock, pruebas de integracion, Docker, CI con GitHub Actions y despliegue gratuito en Render y Vercel.
