// ====== DASHBOARD ADMINISTRADOR ======
// Todas las operaciones de escritura viajan con el token JWT; el backend exige rol ADMIN.
// La proteccion de esta pagina en el navegador es solo de experiencia de usuario:
// la seguridad real esta en la API.

const ACCESO_ADMIN = Auth.requireAuth({ admin: true });

let productosEnPreview = [];
let imagenBase64 = "";

const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

// ---------------- Categorias ----------------
async function cargarCategorias() {
  try {
    const categorias = await Api.get("/categorias", { auth: false });
    const select = document.getElementById("select-categoria");
    select.innerHTML = `<option value="">Seleccione una categoria</option>`;
    categorias.forEach(cat => {
      const option = document.createElement("option");
      option.value = cat.idCategoria;
      option.textContent = cat.nombreCategoria;
      select.appendChild(option);
    });
  } catch (err) {
    Swal.fire("Error", `No se pudieron cargar las categorias: ${err.message}`, "error");
  }
}

function initCrearCategoria() {
  document.getElementById("crearCategoria").addEventListener("click", async () => {
    const input = document.getElementById("nombreCategoria");
    const nombre = input.value.trim();
    if (!nombre) {
      Swal.fire("Atencion", "Debes ingresar un nombre", "warning");
      return;
    }
    try {
      const nueva = await Api.post("/categorias", { nombre });
      Swal.fire("Exito", `Categoria "${nueva.nombreCategoria}" creada`, "success");
      input.value = "";
      await cargarCategorias();
    } catch (err) {
      Swal.fire("Error", err.message, "error");
    }
  });
}

// ---------------- Inventario ----------------
function actualizarResumenInventario(productos) {
  const valorTotal = productos.reduce((acc, p) => acc + (Number(p.precioUnitario) || 0) * (Number(p.stock) || 0), 0);
  const precioPromedio = productos.length
    ? productos.reduce((acc, p) => acc + (Number(p.precioUnitario) || 0), 0) / productos.length
    : 0;

  document.getElementById("total-registros").textContent = productos.length;
  document.getElementById("valor-total").textContent = formatCOP(valorTotal);
  document.getElementById("precio-promedio").textContent = formatCOP(precioPromedio);
}

async function cargarInventarioBackend() {
  const tabla = document.getElementById("cuerpo-tabla-inventario");
  let productos;
  try {
    productos = await Api.get("/productos", { auth: false });
  } catch (err) {
    tabla.innerHTML = `<tr><td colspan="8" class="text-center">${escapeHtml(err.message)}</td></tr>`;
    return;
  }

  tabla.innerHTML = productos.map(p => `
    <tr>
      <td data-label="Id">${p.id}</td>
      <td data-label="Nombre del Producto">${escapeHtml(p.nombre)}</td>
      <td data-label="Precio (COP)">${formatCOP(p.precioUnitario)}</td>
      <td data-label="Descripcion del Producto" class="descripcion-truncada">
        <span class="texto-corto">${escapeHtml((p.descripcion || "").slice(0, 60))}${(p.descripcion || "").length > 60 ? "..." : ""}</span>
        <span class="texto-completo d-none">${escapeHtml(p.descripcion)}</span>
        ${(p.descripcion || "").length > 60 ? '<button class="ver-mas-btn">Ver mas</button>' : ""}
      </td>
      <td data-label="Stock">${p.stock}</td>
      <td data-label="Imagen"><img src="${escapeHtml(safeImageUrl(p.imagen))}" alt="${escapeHtml(p.nombre)}" style="width:50px;"
          onerror="this.onerror=null;this.src='${APP_CONFIG.PLACEHOLDER_IMG}'"></td>
      <td data-label="Estado">${p.stock > 0 ? "Disponible" : "Agotado"}<br><small class="text-muted">${escapeHtml(p.nombreCategoria || "")}</small></td>
      <td data-label="Acciones"><button class="btn-eliminar btn btn-danger btn-sm" data-id="${p.id}">Eliminar</button></td>
    </tr>`).join("");

  tabla.querySelectorAll(".btn-eliminar").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const r = await Swal.fire({
        title: `Eliminar producto ${id}?`,
        text: "Si el producto tiene ventas se retira del catalogo conservando el historial.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Si, eliminar",
        cancelButtonText: "Cancelar"
      });
      if (!r.isConfirmed) return;
      try {
        await Api.del(`/productos/${id}`);
        await cargarInventarioBackend();
      } catch (err) {
        Swal.fire("Error", err.message, "error");
      }
    });
  });

  tabla.querySelectorAll(".ver-mas-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const td = btn.closest(".descripcion-truncada");
      td.querySelector(".texto-corto").classList.add("d-none");
      td.querySelector(".texto-completo").classList.remove("d-none");
      btn.remove();
    });
  });

  actualizarResumenInventario(productos);
}

// ---------------- Pedidos ----------------
async function cargarPedidos() {
  const tabla = document.getElementById("cuerpo-tabla-pedidos");
  if (!tabla) return;
  try {
    const pedidos = await Api.get("/pedidos");
    if (pedidos.length === 0) {
      tabla.innerHTML = `<tr><td colspan="6" class="text-center text-muted">Aun no hay pedidos</td></tr>`;
      return;
    }
    tabla.innerHTML = pedidos.map(p => `
      <tr>
        <td>#${p.id}</td>
        <td>${new Date(p.fechaPedido).toLocaleString("es-CO")}</td>
        <td>${escapeHtml(p.cliente)}<br><small class="text-muted">${escapeHtml(p.email)}</small></td>
        <td>${p.items.map(i => `${i.cantidad} x ${escapeHtml(i.nombreProducto)}`).join("<br>")}</td>
        <td>${formatCOP(p.total)}</td>
        <td><button class="btn btn-outline-danger btn-sm btn-cancelar-pedido" data-id="${p.id}">Cancelar</button></td>
      </tr>`).join("");

    tabla.querySelectorAll(".btn-cancelar-pedido").forEach(btn => {
      btn.addEventListener("click", async () => {
        const r = await Swal.fire({
          title: `Cancelar pedido #${btn.dataset.id}?`,
          text: "Las unidades se devolveran al inventario.",
          icon: "warning",
          showCancelButton: true,
          confirmButtonText: "Si, cancelar",
          cancelButtonText: "Volver"
        });
        if (!r.isConfirmed) return;
        try {
          await Api.del(`/pedidos/${btn.dataset.id}`);
          await Promise.all([cargarPedidos(), cargarInventarioBackend()]);
        } catch (err) {
          Swal.fire("Error", err.message, "error");
        }
      });
    });
  } catch (err) {
    tabla.innerHTML = `<tr><td colspan="6" class="text-center">${escapeHtml(err.message)}</td></tr>`;
  }
}

// ---------------- Crear producto (vista previa + guardado) ----------------
function renderPreviewCard(producto) {
  const container = document.getElementById("previewCards");
  const card = document.createElement("div");
  card.className = "product-card col-12 col-md-6 col-lg-4 preview";
  card.innerHTML = `
    <img src="${escapeHtml(producto.imagen || APP_CONFIG.PLACEHOLDER_IMG)}" alt="${escapeHtml(producto.nombre)}" class="product-image">
    <div class="product-info">
      <h3 class="product-name">${escapeHtml(producto.nombre)}</h3>
      <p class="product-description">${escapeHtml(producto.descripcion)}</p>
      <div class="product-price">${formatCOP(producto.precioUnitario)}</div>
      <small>Stock: ${producto.stock}</small>
      <button class="btn-cart eliminar-btn mt-2" type="button">Quitar <i class="bi bi-trash3-fill"></i></button>
    </div>`;

  card.querySelector(".eliminar-btn").addEventListener("click", () => {
    card.remove();
    productosEnPreview = productosEnPreview.filter(p => p !== producto);
    if (productosEnPreview.length === 0) document.getElementById("confirmar-guardar").classList.remove("visible");
  });

  container.appendChild(card);
}

document.getElementById("admin-insert").addEventListener("submit", function (e) {
  e.preventDefault();
  const formData = new FormData(this);

  const idCategoria = Number(formData.get("categoria"));
  if (!idCategoria) {
    Swal.fire("Atencion", "Debes seleccionar una categoria", "warning");
    return;
  }

  const producto = {
    nombre: String(formData.get("name") || "").trim(),
    idCategoria,
    precioUnitario: Math.round(Number(formData.get("price")) || 0),
    stock: Math.max(0, Math.floor(Number(formData.get("stock")) || 0)),
    descripcion: String(formData.get("description") || "").trim(),
    imagen: imagenBase64 || null
  };

  if (!producto.nombre || producto.precioUnitario <= 0) {
    Swal.fire("Atencion", "Nombre y precio mayor a cero son obligatorios", "warning");
    return;
  }

  productosEnPreview.push(producto);
  renderPreviewCard(producto);
  document.getElementById("confirmar-guardar").classList.add("visible");
  this.reset();
  document.getElementById("nombreImagen").textContent = "";
  imagenBase64 = "";
});

document.getElementById("confirmar-guardar").addEventListener("click", async () => {
  if (productosEnPreview.length === 0) {
    Swal.fire("Atencion", "No hay productos en vista previa", "warning");
    return;
  }

  const errores = [];
  for (const p of [...productosEnPreview]) {
    try {
      await Api.post("/productos", p);
      productosEnPreview = productosEnPreview.filter(x => x !== p);
    } catch (err) {
      const detalle = Object.values(err.details || {}).join(", ");
      errores.push(`${p.nombre}: ${detalle || err.message}`);
    }
  }

  document.getElementById("previewCards").innerHTML = "";
  productosEnPreview.forEach(renderPreviewCard);
  if (productosEnPreview.length === 0) document.getElementById("confirmar-guardar").classList.remove("visible");

  await cargarInventarioBackend();

  if (errores.length) {
    Swal.fire("Algunos productos no se guardaron", errores.join("\n"), "error");
  } else {
    Swal.fire("Guardado", "Productos guardados correctamente", "success");
  }
});

document.getElementById("imagenProducto").addEventListener("change", function (event) {
  const archivo = event.target.files[0];
  imagenBase64 = "";
  document.getElementById("nombreImagen").textContent = "";
  if (!archivo) return;

  if (archivo.size > MAX_IMAGE_BYTES) {
    Swal.fire("Imagen muy pesada", "La imagen debe pesar menos de 1.5 MB", "warning");
    this.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = e => { imagenBase64 = e.target.result; };
  reader.readAsDataURL(archivo);
  document.getElementById("nombreImagen").textContent = `Archivo: ${archivo.name}`;
});

// ---------------- Sesion ----------------
function cerrarSesion() {
  Swal.fire({
    title: "Deseas cerrar sesion?",
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Si, cerrar sesion",
    cancelButtonText: "Cancelar"
  }).then(result => {
    if (result.isConfirmed) Auth.logout();
  });
}

// ---------------- Inicializacion ----------------
window.addEventListener("DOMContentLoaded", async () => {
  if (!ACCESO_ADMIN) return;
  const usuario = Auth.getUser();
  document.getElementById("bienvenidaAdmin").textContent = `Bienvenido, ${usuario.nombre || "administrador"}`;
  document.getElementById("adminCorreo").textContent = usuario.correo || "-";

  // El boton de sesion del dashboard siempre cierra sesion.
  const botonSesion = document.getElementById("botonSesion");
  botonSesion.innerHTML = `<i class="bi bi-box-arrow-right me-2"></i><strong>Cerrar sesion</strong>`;
  botonSesion.setAttribute("href", "#");
  botonSesion.onclick = e => { e.preventDefault(); cerrarSesion(); };

  initCrearCategoria();
  document.getElementById("actualizar-inventario").addEventListener("click", cargarInventarioBackend);
  document.getElementById("actualizar-pedidos").addEventListener("click", cargarPedidos);

  await Promise.all([cargarCategorias(), cargarInventarioBackend(), cargarPedidos()]);
});
