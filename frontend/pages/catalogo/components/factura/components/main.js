// ====== FACTURA ======
// Muestra un pedido real consultado al backend (GET /pedidos/{id}).
// El total proviene del servidor; los precios se consideran con IVA incluido.

document.addEventListener("DOMContentLoaded", async () => {
    if (!Auth.requireAuth()) return;

    const params = new URLSearchParams(window.location.search);
    const pedidoId = params.get("pedido") || localStorage.getItem("pedidoId");

    if (!pedidoId) {
        await Swal.fire({ icon: "info", title: "Sin pedido", text: "No hay un pedido para mostrar." });
        window.location.href = "/frontend/pages/catalogo/components/catalogo.html";
        return;
    }

    try {
        const pedido = await Api.get(`/pedidos/${encodeURIComponent(pedidoId)}`);
        renderFactura(pedido);
    } catch (error) {
        Swal.fire({ icon: "error", title: "No fue posible cargar la factura", text: error.message });
    }

    document.getElementById("btnDescargar").addEventListener("click", descargarFactura);
});

function renderFactura(pedido) {
    document.getElementById("nombreCliente").textContent = pedido.cliente;
    document.getElementById("telefonoCliente").textContent = pedido.telefono || "No registrado";
    document.getElementById("correoCliente").textContent = pedido.email;
    document.getElementById("numeroFactura").textContent = `#${String(pedido.id).padStart(5, "0")}`;
    document.getElementById("fechaFactura").textContent = new Date(pedido.fechaPedido).toLocaleString("es-CO");

    const cuerpo = document.getElementById("tablaProductosFactura");
    cuerpo.innerHTML = pedido.items.map(item => `
        <tr>
            <td>${escapeHtml(item.nombreProducto)}</td>
            <td>${item.cantidad}</td>
            <td>${formatCOP(item.precioUnitario)}</td>
            <td>${formatCOP(item.subtotal)}</td>
        </tr>`).join("");

    const total = Number(pedido.total) || 0;
    const base = Math.round(total / (1 + APP_CONFIG.IVA));
    document.getElementById("subtotalFactura").textContent = formatCOP(base);
    document.getElementById("ivaFactura").textContent = formatCOP(total - base);
    document.getElementById("totalFactura").textContent = formatCOP(total);
    document.title = `Factura ${document.getElementById("numeroFactura").textContent} - La Cafetalera`;
}

function descargarFactura() {
    const elemento = document.querySelector(".inovice");
    const numero = document.getElementById("numeroFactura").textContent.replace("#", "");

    Swal.fire({
        title: "Generando PDF...",
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    html2pdf().set({
        margin: 0,
        filename: `Factura-LaCafetalera-${numero}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, scrollY: 0 },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        pagebreak: { mode: ["avoid-all", "css", "legacy"] }
    }).from(elemento).save().then(() => {
        Swal.close();
        const numeroWhatsapp = APP_CONFIG.WHATSAPP_NUMBER;
        if (numeroWhatsapp) {
            const mensaje = encodeURIComponent(`Hola, realice el pedido #${numero} en La Cafetalera. Adjunto la factura en PDF.`);
            window.open(`https://wa.me/${numeroWhatsapp}?text=${mensaje}`, "_blank", "noopener");
        } else {
            Swal.fire({ icon: "success", title: "Factura descargada", text: "Gracias por tu compra simulada en La Cafetalera.", timer: 2500, showConfirmButton: false });
        }
    }).catch(error => {
        Swal.fire({ icon: "error", title: "Error al generar el PDF", text: error.message });
    });
}
