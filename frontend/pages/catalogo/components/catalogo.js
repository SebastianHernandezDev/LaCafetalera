// ====== CATALOGO ======
// Los productos se leen siempre del backend. Se guarda una copia en localStorage ("products")
// solo para que el carrito y la factura puedan mostrar nombre, imagen y precio sin otra peticion.

function showcart() {
    const carritoBtn = document.getElementById("carritoFlotante");
    const carritoOffcanvas = document.getElementById("carritoOffcanvas");
    if (!carritoBtn || !carritoOffcanvas) return;

    // El administrador no compra: no se muestra el carrito.
    if (Auth.isAdmin()) {
        carritoBtn.setAttribute("hidden", "true");
        return;
    }

    carritoBtn.removeAttribute("hidden");

    carritoBtn.addEventListener("click", function (event) {
        event.preventDefault();
        if (!Auth.isLoggedIn()) {
            pedirLogin("Debes iniciar sesion para usar el carrito.");
            return;
        }
        bootstrap.Offcanvas.getOrCreateInstance(carritoOffcanvas).show();
    });

    carritoOffcanvas.addEventListener("show.bs.offcanvas", () => carritoBtn.setAttribute("hidden", "true"));
    carritoOffcanvas.addEventListener("hidden.bs.offcanvas", () => carritoBtn.removeAttribute("hidden"));
}

function pedirLogin(mensaje) {
    Swal.fire({
        icon: "warning",
        title: "Inicia sesion",
        text: mensaje,
        showCancelButton: true,
        confirmButtonText: "Ir al login",
        cancelButtonText: "Seguir viendo"
    }).then(r => {
        if (r.isConfirmed) Auth.redirectToLogin();
    });
}

async function eliminarProductoBackend(productId) {
    try {
        await Api.del(`/productos/${productId}`);
        Swal.fire("Eliminado", "El producto fue retirado del catalogo.", "success");
        renderProducts(await fetchProducts());
    } catch (err) {
        Swal.fire("Error", err.message, "error");
    }
}

async function fetchProducts() {
    const catalogGrid = document.getElementById("catalogGrid");
    try {
        const data = await Api.get("/productos", { auth: false });
        const productos = data.map(p => ({
            id: p.id,
            name: p.nombre || "Producto sin nombre",
            description: p.descripcion || "Sin descripcion",
            image: safeImageUrl(p.imagen),
            price: Number(p.precioUnitario) || 0,
            stock: Number(p.stock) || 0,
            category: p.nombreCategoria || ""
        }));
        saveProducts(productos);
        limpiarCarritoInvalido(productos);
        return productos;
    } catch (err) {
        if (catalogGrid) {
            catalogGrid.innerHTML = `<div class="no-products">${escapeHtml(err.message)}
                <br><button class="btn btn-outline-dark btn-sm mt-3" onclick="location.reload()">Reintentar</button></div>`;
        }
        return null;
    }
}

/** Quita del carrito productos que ya no existen y ajusta cantidades al stock disponible. */
function limpiarCarritoInvalido(productos) {
    const carrito = JSON.parse(localStorage.getItem("cart")) || [];
    const ajustado = carrito
        .map(item => {
            const p = productos.find(x => x.id === item.id);
            if (!p || p.stock <= 0) return null;
            return { ...item, cantidad: Math.min(item.cantidad, p.stock) };
        })
        .filter(Boolean);
    localStorage.setItem("cart", JSON.stringify(ajustado));
}

function getProducts() {
    return JSON.parse(localStorage.getItem("products")) || [];
}

function saveProducts(products) {
    localStorage.setItem("products", JSON.stringify(products));
}

function aplicarFiltroNombre() {
    const normalizar = str => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const nombreBuscado = normalizar(document.getElementById("buscadorNombre").value);
    renderProducts(getProducts().filter(p => normalizar(p.name).includes(nombreBuscado)));
}

function renderProducts(productos = null) {
    const products = productos || getProducts();
    const catalogGrid = document.getElementById("catalogGrid");
    const isAdmin = Auth.isAdmin();

    if (!catalogGrid) return;

    if (products.length === 0) {
        catalogGrid.innerHTML = `<div class="no-products">No hay productos disponibles.</div>`;
        return;
    }

    catalogGrid.innerHTML = products.map(product => {
        const agotado = product.stock <= 0;
        const accion = isAdmin
            ? `<button class="btn-delete-product" data-id="${product.id}">
                   <i class="fas fa-trash"></i> Eliminar del catalogo
               </button>`
            : `<button class="btn-cart" data-id="${product.id}" ${agotado ? "disabled" : ""}>
                   <i class="fas fa-shopping-cart"></i> ${agotado ? "AGOTADO" : "AGREGAR AL CARRITO"}
               </button>`;
        return `
        <div class="product-card" data-id="${product.id}">
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" class="product-image"
                onerror="this.onerror=null;this.src='${APP_CONFIG.PLACEHOLDER_IMG}'">
            <div class="product-info">
                <h3 class="product-name">${escapeHtml(product.name)}</h3>
                <p class="product-description">${escapeHtml(product.description)}</p>
                <div class="product-price">${formatCOP(product.price)}</div>
                <small class="text-muted d-block mb-2">${agotado ? "Sin stock" : `${product.stock} disponibles`}</small>
                ${accion}
            </div>
        </div>`;
    }).join("");

    catalogGrid.querySelectorAll(".btn-cart").forEach(button => {
        button.addEventListener("click", (e) => addToCart(Number(button.dataset.id), e));
    });

    catalogGrid.querySelectorAll(".btn-delete-product").forEach(button => {
        button.addEventListener("click", function () {
            const id = Number(this.dataset.id);
            Swal.fire({
                title: "Estas seguro?",
                text: "El producto se retirara del catalogo.",
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Si, eliminar",
                cancelButtonText: "Cancelar"
            }).then(result => {
                if (result.isConfirmed) eliminarProductoBackend(id);
            });
        });
    });
}

function addToCart(productId, event) {
    if (!Auth.isLoggedIn()) {
        pedirLogin("Debes iniciar sesion para agregar productos al carrito.");
        return;
    }

    const product = getProducts().find(p => p.id === productId);
    if (!product) return;

    const enCarrito = (JSON.parse(localStorage.getItem("cart")) || []).find(i => i.id === productId);
    if (enCarrito && enCarrito.cantidad >= product.stock) {
        Swal.fire({ icon: "info", title: "Stock maximo", text: `Solo hay ${product.stock} unidades disponibles.`, timer: 2000, showConfirmButton: false });
        return;
    }

    if (agregarAlCarrito(productId)) {
        const button = event.target.closest("button");
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-check"></i> Agregado';
        button.disabled = true;
        setTimeout(() => {
            button.innerHTML = originalText;
            button.disabled = false;
        }, 1200);
    }
}

// Inicializacion
document.addEventListener("DOMContentLoaded", async () => {
    showcart();
    const productos = await fetchProducts();
    if (productos) renderProducts(productos);
    if (typeof actualizarContador === "function") actualizarContador();

    const buscador = document.getElementById("buscadorNombre");
    if (buscador) buscador.addEventListener("input", aplicarFiltroNombre);
});
