// ====== CARRITO (pagina completa) ======
// El carrito vive en localStorage ("cart": [{ id, cantidad }]).
// Al confirmar se envia en UNA sola peticion: POST /pedidos { items: [{ idProducto, cantidad }] }.
// El backend valida stock, descuenta inventario y calcula el total.

function obtenerCarrito() {
    return JSON.parse(localStorage.getItem("cart")) || [];
}

function guardarCarrito(carrito) {
    localStorage.setItem("cart", JSON.stringify(carrito));
}

function obtenerProductos() {
    return JSON.parse(localStorage.getItem("products")) || [];
}

function eliminarDelCarrito(productId) {
    guardarCarrito(obtenerCarrito().filter(item => item.id !== productId));
    mostrarProductosCarrito();
}

function cambiarCantidad(productId, nuevaCantidad) {
    if (nuevaCantidad <= 0) {
        eliminarDelCarrito(productId);
        return;
    }
    const producto = obtenerProductos().find(p => p.id === productId);
    if (producto && producto.stock !== undefined && nuevaCantidad > producto.stock) {
        Swal.fire({ icon: "info", title: "Stock maximo", text: `Solo hay ${producto.stock} unidades disponibles.`, timer: 2000, showConfirmButton: false });
        return;
    }
    const carrito = obtenerCarrito();
    const item = carrito.find(i => i.id === productId);
    if (item) {
        item.cantidad = nuevaCantidad;
        guardarCarrito(carrito);
        mostrarProductosCarrito();
    }
}

function vaciarCarrito() {
    if (obtenerCarrito().length === 0) {
        Swal.fire({ title: "Carrito vacio", text: "No hay productos para eliminar.", icon: "info", timer: 2000, showConfirmButton: false });
        return;
    }
    Swal.fire({
        title: "Estas seguro?",
        text: "Se eliminaran todos los productos del carrito",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Si, vaciar carrito",
        cancelButtonText: "Cancelar"
    }).then(result => {
        if (result.isConfirmed) {
            localStorage.removeItem("cart");
            mostrarProductosCarrito();
        }
    });
}

function calcularTotal() {
    const productos = obtenerProductos();
    return obtenerCarrito().reduce((total, item) => {
        const p = productos.find(x => x.id === item.id);
        return p ? total + p.price * item.cantidad : total;
    }, 0);
}

function actualizarResumen() {
    const total = formatCOP(calcularTotal());
    document.getElementById("totalProductos").textContent = total;
    document.getElementById("totalGeneral").textContent = total;
    document.getElementById("continuarCompra").disabled = obtenerCarrito().length === 0;
}

function mostrarProductosCarrito() {
    const productos = obtenerProductos();
    const carrito = obtenerCarrito();
    const contenedor = document.getElementById("contenedorProductos");

    contenedor.querySelectorAll("[data-product-id]").forEach(el => {
        if (el.classList.contains("linea-carrito")) el.remove();
    });

    if (carrito.length === 0) {
        document.getElementById("carritoVacio").style.display = "block";
        document.getElementById("contenidoCarrito").style.display = "none";
        actualizarResumen();
        return;
    }

    document.getElementById("carritoVacio").style.display = "none";
    document.getElementById("contenidoCarrito").style.display = "block";

    const html = carrito.map(item => {
        const p = productos.find(x => x.id === item.id);
        if (!p) return "";
        return `
        <div class="linea-carrito d-flex flex-column flex-md-row align-items-start border-bottom pb-3 mb-3" data-product-id="${p.id}">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}"
                class="me-0 me-md-3 mb-3 mb-md-0 rounded align-self-center align-self-md-start"
                style="width: 130px; height: 160px; object-fit: cover;"
                onerror="this.onerror=null;this.src='${APP_CONFIG.PLACEHOLDER_IMG}'">
            <div class="flex-grow-1">
                <div class="d-flex flex-column flex-md-row justify-content-between align-items-start">
                    <div class="w-100 w-md-auto">
                        <h4 class="mb-1">${escapeHtml(p.name)}</h4>
                        <button class="btn btn-outline-danger py-1 px-3 mt-2 eliminar-producto" style="font-size: 0.9rem;"
                            data-product-id="${p.id}">Eliminar</button>
                        <div class="card mt-3"><div class="card-body"><p class="card-text">${escapeHtml(p.description)}</p></div></div>
                    </div>
                    <div class="text-start text-md-end mt-3 mt-md-0">
                        <div class="d-flex align-items-center justify-content-start justify-content-md-end mb-2">
                            <span class="m-2 text-muted">Cantidad:</span>
                            <button class="btn btn-outline-warning btn-sm btn-cantidad" data-product-id="${p.id}" data-action="decrease">-</button>
                            <span class="mx-3">${item.cantidad}</span>
                            <button class="btn btn-outline-primary btn-sm btn-cantidad" data-product-id="${p.id}" data-action="increase">+</button>
                        </div>
                        <div class="fw-bold fs-5 mt-1">Precio: ${formatCOP(p.price)}</div>
                        <div class="text-muted small mt-2">Subtotal: ${formatCOP(p.price * item.cantidad)}</div>
                    </div>
                </div>
            </div>
        </div>`;
    }).join("");

    document.getElementById("headerProductos").insertAdjacentHTML("afterend", html);

    contenedor.querySelectorAll(".eliminar-producto").forEach(btn =>
        btn.addEventListener("click", () => eliminarDelCarrito(Number(btn.dataset.productId))));

    contenedor.querySelectorAll(".btn-cantidad").forEach(btn =>
        btn.addEventListener("click", () => {
            const id = Number(btn.dataset.productId);
            const item = obtenerCarrito().find(i => i.id === id);
            if (!item) return;
            cambiarCantidad(id, item.cantidad + (btn.dataset.action === "increase" ? 1 : -1));
        }));

    actualizarResumen();
}

async function realizarPedido() {
    const carrito = obtenerCarrito();
    if (carrito.length === 0) return;

    const confirmacion = await Swal.fire({
        title: "Confirmar pedido",
        html: `Total a pagar: <strong>${formatCOP(calcularTotal())}</strong><br><small>Compra simulada: no se realiza ningun cobro.</small>`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Confirmar",
        cancelButtonText: "Cancelar"
    });
    if (!confirmacion.isConfirmed) return;

    const boton = document.getElementById("continuarCompra");
    boton.disabled = true;
    Swal.fire({ title: "Procesando pedido...", allowOutsideClick: false, didOpen: () => Swal.showLoading() });

    try {
        const pedido = await Api.post("/pedidos", {
            items: carrito.map(item => ({ idProducto: item.id, cantidad: item.cantidad }))
        });
        localStorage.removeItem("cart");
        localStorage.setItem("pedidoId", pedido.id);
        await Swal.fire({ icon: "success", title: "Pedido registrado", text: `Pedido #${pedido.id} creado correctamente.`, timer: 1500, showConfirmButton: false });
        window.location.href = `factura/components/factura.html?pedido=${pedido.id}`;
    } catch (error) {
        Swal.fire({ icon: "error", title: "No se pudo registrar el pedido", text: error.message });
        boton.disabled = false;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    if (!Auth.requireAuth()) return;
    if (Auth.isAdmin()) {
        window.location.href = APP_CONFIG.DASHBOARD_PATH;
        return;
    }
    mostrarProductosCarrito();
    document.getElementById("vaciarCarrito").addEventListener("click", vaciarCarrito);
    document.getElementById("continuarCompra").addEventListener("click", realizarPedido);
});
