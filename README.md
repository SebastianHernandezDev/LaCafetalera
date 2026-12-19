<div align="center">

# ☕ La Cafetalera — Backend API

**API REST del e-commerce que le da identidad y marca de origen a las familias cafeteras de Colombia.**

![Java](https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.5-6DB33F?logo=springboot&logoColor=white)
![Spring Security](https://img.shields.io/badge/Spring%20Security-JWT-6DB33F?logo=springsecurity&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-multi--stage-2496ED?logo=docker&logoColor=white)
![Maven](https://img.shields.io/badge/Maven-3.9-C71A36?logo=apachemaven&logoColor=white)

[Demo en vivo](#-demo) · [Frontend](https://github.com/SebastianHernandezDev/LaCafetalera) · [Endpoints](#-referencia-de-la-api) · [Instalación](#-instalación-y-ejecución-local)

</div>

---

## 📖 Tabla de contenido

1. [Contexto y propósito](#-contexto-y-propósito)
2. [Demo](#-demo)
3. [Funcionalidades](#-funcionalidades)
4. [Stack tecnológico](#-stack-tecnológico)
5. [Arquitectura](#-arquitectura)
6. [Modelo de datos](#-modelo-de-datos)
7. [Referencia de la API](#-referencia-de-la-api)
8. [Autenticación con JWT](#-autenticación-con-jwt)
9. [Variables de entorno](#-variables-de-entorno)
10. [Instalación y ejecución local](#-instalación-y-ejecución-local)
11. [Docker](#-docker)
12. [Despliegue y CI/CD](#-despliegue-y-cicd)
13. [Estructura del proyecto](#-estructura-del-proyecto)
14. [Roadmap técnico](#-roadmap-técnico)
15. [Autor](#-autor)

---

## 🌱 Contexto y propósito

**La Cafetalera** es un e-commerce pensado para **productores colombianos de café** que quieren destacar y construir una **marca de origen propia**, sin depender de intermediarios que desvalorizan el grano o lo venden a precios muy bajos.

La idea central: que cada **familia cafetera** pueda crear un café de origen, darle identidad y venderlo directamente al consumidor.

Este repositorio contiene el **backend**: una API REST que gestiona catálogo, categorías, usuarios, autenticación y pedidos. El cliente web vive en un repositorio aparte:
👉 [**LaCafetalera (Frontend)**](https://github.com/SebastianHernandezDev/LaCafetalera)

---

## 🚀 Demo

| Recurso | URL |
|---|---|
| Frontend | _Por completar tras el despliegue_ |
| API base | _Por completar tras el despliegue_ |
| Health check | `GET /hello` |

> ⏱️ **Nota para quien revise el demo:** el backend está alojado en un plan gratuito que se suspende tras unos minutos sin tráfico. La primera petición puede tardar cerca de un minuto en responder; las siguientes son inmediatas.

**Credenciales de prueba**

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | _Por completar_ | _Por completar_ |
| Cliente | _Por completar_ | _Por completar_ |

---

## ✨ Funcionalidades

- **Catálogo de productos**: CRUD completo con precio, stock, descripción e imagen.
- **Categorías**: organización del catálogo; relación 1:N con productos.
- **Registro e inicio de sesión** de usuarios con contraseñas cifradas (**BCrypt**).
- **Autenticación stateless con JWT** (tokens con vigencia de 24 horas).
- **Pedidos**: el pedido se crea asociado al usuario autenticado, tomando su identidad del token.
- **Detalle de pedido** con **cálculo automático de subtotales y total**: al agregar, modificar o eliminar una línea, el total del pedido se recalcula en el servidor a partir del precio vigente del producto.
- **Cuenta de administrador semilla** creada automáticamente al iniciar si no existe (`DataLoader`).
- **CORS configurado** para el frontend desplegado y para desarrollo local.
- **Empaquetado en Docker** (build multi-etapa) y pipeline de **CI/CD con GitHub Actions**.

---

## 🧰 Stack tecnológico

| Capa | Tecnología |
|---|---|
| Lenguaje | Java 17 |
| Framework | Spring Boot 3.3.5 (Web, Data JPA, Security, Validation) |
| Persistencia | Hibernate / JPA · MySQL 8 (`mysql-connector-j`) |
| Seguridad | Spring Security · JWT (`jjwt` 0.11.5, HS256) · BCrypt |
| Build | Maven (Maven Wrapper incluido) |
| Contenedores | Docker (build multi-etapa) |
| CI/CD | GitHub Actions → Amazon ECR → AWS App Runner |

---

## 🏗️ Arquitectura

Arquitectura en capas clásica de Spring Boot, con separación entre transporte (DTO) y persistencia (entidades):

```mermaid
flowchart LR
    C[Cliente Web] -->|HTTP + JWT| F[JwtAuthenticationFilter]
    F --> CT[Controllers]
    CT --> S[Services]
    S --> R[Repositories JPA]
    R --> DB[(MySQL)]
    CT -.recibe.-> D[DTOs]
```

| Capa | Responsabilidad |
|---|---|
| `controllers` | Exponen los endpoints REST y traducen DTO ↔ entidad. |
| `services` | Lógica de negocio: cifrado de contraseñas, cálculo de subtotales y totales, transacciones. |
| `repositories` | Interfaces `JpaRepository` (consultas derivadas como `findByEmail`, `findByPedidoId`). |
| `models` | Entidades JPA y relaciones. |
| `DTO` | Objetos de entrada/salida para no exponer directamente el modelo. |
| `config` | Seguridad, filtro JWT, CORS, Jackson y carga de datos iniciales. |

---

## 🗄️ Modelo de datos

```mermaid
erDiagram
    USUARIO ||--o{ PEDIDO : realiza
    PEDIDO ||--|{ DETALLE_PEDIDO : contiene
    PRODUCTO ||--o{ DETALLE_PEDIDO : aparece_en
    CATEGORIA ||--o{ PRODUCTO : agrupa

    USUARIO {
        long idUsuario PK
        string nombre
        string apellido
        string telefono
        string email UK
        string contrasena "BCrypt"
        boolean habilitado
    }
    PEDIDO {
        long id_pedido PK
        long idUsuario FK
        timestamp fechaPedido
        long total
    }
    DETALLE_PEDIDO {
        long idDetallePedido PK
        long idPedido FK
        long idProducto FK
        int cantidad
        long subtotal
    }
    PRODUCTO {
        long idProducto PK
        string nombre
        long precioUnitario
        int stock
        text descripcion
        longtext imagen
        long idCategoria FK
    }
    CATEGORIA {
        long idCategoria PK
        string nombre
    }
```

El esquema se genera y actualiza automáticamente con Hibernate (`spring.jpa.hibernate.ddl-auto=update`).

---

## 📡 Referencia de la API

**Acceso**: `Público` = no requiere token · `JWT` = requiere `Authorization: Bearer <token>`.

### Autenticación — `/auth`

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `POST` | `/auth/register` | Público | Registra un usuario nuevo. |
| `POST` | `/auth/login` | Público | Inicia sesión y devuelve el token JWT. |
| `GET` | `/auth/test` | Público | Verifica que el controlador responde. |

### Productos — `/productos`

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/productos` | Público | Lista el catálogo. |
| `GET` | `/productos/{id}` | Público | Detalle de un producto. |
| `POST` | `/productos` | Público* | Crea un producto. |
| `PUT` | `/productos/{id}` | Público* | Actualiza un producto. |
| `DELETE` | `/productos/{id}` | Público* | Elimina un producto. |

### Categorías — `/categorias`

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/categorias` | Público | Lista las categorías. |
| `GET` | `/categorias/{id}` | Público | Detalle de una categoría. |
| `POST` | `/categorias` | Público* | Crea una categoría. |
| `PUT` | `/categorias/{id}` | Público* | Actualiza una categoría. |
| `DELETE` | `/categorias/{id}` | Público* | Elimina una categoría. |

### Usuarios — `/usuarios`

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/usuarios` | Público* | Lista usuarios. |
| `GET` | `/usuarios/{id}` | Público* | Detalle de un usuario. |
| `POST` | `/usuarios` | Público* | Crea un usuario. |
| `PUT` | `/usuarios/{id}` | Público* | Actualiza un usuario. |
| `DELETE` | `/usuarios/{id}` | Público* | Elimina un usuario. |
| `POST` | `/usuarios/login` | Público | Login alternativo; devuelve el token. |

### Pedidos — `/pedidos`

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/pedidos` | JWT | Lista los pedidos. |
| `GET` | `/pedidos/{id}` | JWT | Detalle de un pedido con sus líneas. |
| `POST` | `/pedidos` | JWT | Crea un pedido vacío para el usuario del token. |
| `PUT` | `/pedidos/{id}` | JWT | Reasigna el usuario del pedido. |
| `DELETE` | `/pedidos/{id}` | JWT | Elimina un pedido. |

### Detalle de pedidos — `/detalle-pedidos`

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/detalle-pedidos` | JWT | Lista todas las líneas. |
| `GET` | `/detalle-pedidos/{id}` | JWT | Detalle de una línea. |
| `POST` | `/detalle-pedidos` | JWT | Agrega un producto al pedido y **recalcula el total**. |
| `PUT` | `/detalle-pedidos/{id}` | JWT | Cambia producto o cantidad y **recalcula el total**. |
| `DELETE` | `/detalle-pedidos/{id}` | JWT | Elimina la línea y **recalcula el total**. |

### Otros

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/hello` | JWT | Comprobación de que la aplicación está viva. |
| `GET` | `/admin/info` | JWT | Información de la cuenta administradora. |

> \* Estos endpoints hoy no exigen token. Restringirlos por rol está contemplado en el [roadmap](#-roadmap-técnico).

### Ejemplos de uso

**Registrar un usuario**

```bash
curl -X POST http://localhost:8080/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "María",
    "apellido": "Gómez",
    "telefono": "3001234567",
    "email": "maria@correo.com",
    "contrasena": "MiClave123*"
  }'
```

**Iniciar sesión**

```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "maria@correo.com", "contrasena": "MiClave123*"}'
```

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "rol": "usuario",
  "correo": "maria@correo.com"
}
```

**Crear una categoría y un producto**

```bash
curl -X POST http://localhost:8080/categorias \
  -H "Content-Type: application/json" \
  -d '{"nombre": "Café de origen"}'

curl -X POST http://localhost:8080/productos \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Café Huila 500g",
    "idCategoria": 1,
    "precioUnitario": 32000,
    "stock": 50,
    "descripcion": "Notas a panela y cacao. Familia Rojas, Huila.",
    "imagen": "https://.../cafe-huila.jpg"
  }'
```

**Flujo de compra**

```bash
# 1. Crear el pedido (el usuario sale del token)
curl -X POST http://localhost:8080/pedidos \
  -H "Authorization: Bearer <TOKEN>"

# 2. Agregar productos al pedido (idPedido = id devuelto en el paso 1)
curl -X POST http://localhost:8080/detalle-pedidos \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"idPedido": 1, "idProducto": 1, "cantidad": 2}'

# 3. Consultar el pedido con su total calculado
curl http://localhost:8080/pedidos/1 \
  -H "Authorization: Bearer <TOKEN>"
```

---

## 🔐 Autenticación con JWT

1. El cliente envía sus credenciales a `POST /auth/login`.
2. El servidor valida el usuario (BCrypt) y devuelve un **token JWT firmado con HS256**, con el correo como *subject* y **24 horas** de vigencia.
3. En cada petición protegida, el cliente envía `Authorization: Bearer <token>`.
4. `JwtAuthenticationFilter` valida firma, usuario y expiración, y puebla el contexto de seguridad de Spring.

La sesión es **stateless**: el servidor no guarda estado de sesión.

---

## ⚙️ Variables de entorno

| Variable | Obligatoria | Descripción | Ejemplo |
|---|---|---|---|
| `DB_URL` | ✅ | URL JDBC de MySQL | `jdbc:mysql://localhost:3306/lacafetalera?useSSL=false&serverTimezone=UTC` |
| `DB_USERNAME` | ✅ | Usuario de la base de datos | `root` |
| `DB_PASSWORD` | ✅ | Contraseña de la base de datos | `********` |

> 🔒 Nunca subas credenciales al repositorio. En producción se configuran como variables del servicio de hosting.

---

## 💻 Instalación y ejecución local

### Requisitos

- **JDK 17**
- **MySQL 8** (o compatible)
- Maven (opcional: el proyecto incluye `mvnw`)

### Pasos

```bash
# 1. Clonar
git clone https://github.com/SebastianHernandezDev/LaCafetaleraBackend.git
cd LaCafetaleraBackend

# 2. Crear la base de datos
mysql -u root -p -e "CREATE DATABASE lacafetalera CHARACTER SET utf8mb4;"

# 3. Definir variables de entorno (Linux / macOS)
export DB_URL="jdbc:mysql://localhost:3306/lacafetalera?useSSL=false&serverTimezone=UTC&characterEncoding=UTF-8"
export DB_USERNAME="root"
export DB_PASSWORD="tu_password"

# En Windows (PowerShell):
# $env:DB_URL="jdbc:mysql://localhost:3306/lacafetalera?useSSL=false&serverTimezone=UTC"
# $env:DB_USERNAME="root"; $env:DB_PASSWORD="tu_password"

# 4. Ejecutar
./mvnw spring-boot:run
```

La API queda disponible en **http://localhost:8080**. Las tablas se crean automáticamente en el primer arranque.

### Compilar el JAR

```bash
./mvnw clean package -DskipTests
java -jar target/API_REST-0.0.1-SNAPSHOT.jar
```

---

## 🐳 Docker

El `Dockerfile` usa **build multi-etapa**: compila con Maven + JDK 17 y deja una imagen final liviana.

```bash
docker build -t lacafetalera-backend .

docker run -p 8080:8080 \
  -e DB_URL="jdbc:mysql://host.docker.internal:3306/lacafetalera?useSSL=false&serverTimezone=UTC" \
  -e DB_USERNAME=root \
  -e DB_PASSWORD=tu_password \
  lacafetalera-backend
```

---

## 🚢 Despliegue y CI/CD

El workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) se ejecuta en cada *push* a `main`:

1. Compila el proyecto con **JDK 17** y Maven.
2. Construye la imagen Docker.
3. La publica en **Amazon ECR**.
4. Dispara el despliegue en **AWS App Runner**.

**Secrets requeridos en GitHub:** `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `ECR_REPOSITORY_URI`, `APP_RUNNER_SERVICE_ARN`.

---

## 📂 Estructura del proyecto

```
LaCafetaleraBackend/
├── .github/workflows/deploy.yml      # CI/CD hacia AWS App Runner
├── Dockerfile                        # Build multi-etapa
├── pom.xml
└── src/main/
    ├── java/com/LaCafetalera/API_REST/
    │   ├── ApiRestApplication.java
    │   ├── config/                   # Security, JWT filter, Jackson, DataLoader
    │   ├── controllers/              # Auth, Producto, Categoria, Usuario, Pedido, DetallePedido, Admin
    │   ├── services/                 # Lógica de negocio y JwtService
    │   ├── repositories/             # Spring Data JPA
    │   ├── models/                   # Entidades JPA
    │   └── DTO/                      # Objetos de transferencia
    └── resources/application.properties
```

---

## 🗺️ Roadmap técnico

Mejoras planificadas para llevar el proyecto a nivel de producción:

- [ ] **Autorización por roles**: escritura de catálogo restringida a administradores, y pedidos visibles solo para su dueño.
- [ ] **Secretos por entorno**: clave JWT y cuenta administradora configurables por variables de entorno.
- [ ] **DTOs de respuesta**, para no devolver entidades ni campos sensibles.
- [ ] **Validación** con Bean Validation y manejo global de errores (`@ControllerAdvice`).
- [ ] **Control de stock** al confirmar un pedido y estados de pedido (pendiente, pagado, enviado).
- [ ] **Pasarela de pagos** (Wompi / Mercado Pago).
- [ ] **Paginación y filtros** en el catálogo.
- [ ] **Perfil de productor / familia cafetera**: historia, finca, región y trazabilidad del lote.
- [ ] **Documentación interactiva** con OpenAPI / Swagger.
- [ ] **Pruebas** unitarias y de integración con Testcontainers.
- [ ] **Migraciones** con Flyway en lugar de `ddl-auto=update`.

---

## 👤 Autor

**Sebastián Hernández** — Desarrollador de software

[![GitHub](https://img.shields.io/badge/GitHub-SebastianHernandezDev-181717?logo=github)](https://github.com/SebastianHernandezDev)

---

<div align="center">

Hecho con ☕ y orgullo por el café colombiano.

</div>
