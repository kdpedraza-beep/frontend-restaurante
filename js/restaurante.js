// Elementos principales de la página
const loginContent = document.getElementById("login-content");
const appContent = document.getElementById("app-content");
const loginForm = document.forms["login-form"];
const mesaForm = document.forms["mesa-form"];
const reservaForm = document.forms["reserva-form"];
const productoForm = document.forms["producto-form"];
const pedidoForm = document.forms["pedido-form"];
const msgContent = document.getElementById("msg-content");

let idMesa = null;
let idReserva = null;
let idProducto = null;
let mesasDatos = [];
let categoriasDatos = [];
let productosDatos = [];

const mostrarMensaje = (texto, error = false) => {
    msgContent.querySelector("p").textContent = texto;
    msgContent.classList.remove("hidden");
    msgContent.classList.toggle("error", error);
    setTimeout(() => msgContent.classList.add("hidden"), 3000);
};

const mostrarFormulario = (id) => document.getElementById(id).classList.remove("close");
const ocultarFormulario = (id) => document.getElementById(id).classList.add("close");

const manejarError = (error) => {
    console.error(error);
    mostrarMensaje(error.message || "Ocurrió un error", true);
};

// NAVEGACIÓN ENTRE SECCIONES
const mostrarSeccion = (nombre) => {
    document.querySelectorAll(".section").forEach((seccion) => seccion.classList.add("hidden"));
    document.getElementById(nombre + "-section").classList.remove("hidden");
    document.querySelectorAll(".nav-btn").forEach((boton) => {
        boton.classList.toggle("active", boton.dataset.section === nombre);
    });
    if (nombre === "mesas") cargarMesas();
    if (nombre === "reservas") { cargarMesas(); cargarReservas(); }
    if (nombre === "productos") { cargarCategorias(); cargarProductos(); }
    if (nombre === "pedidos") cargarPedidos();
    if (nombre === "inicio") cargarResumen();
};

document.querySelectorAll(".nav-btn").forEach((boton) => {
    boton.addEventListener("click", () => mostrarSeccion(boton.dataset.section));
});

// INICIO Y CIERRE DE SESIÓN
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
        const resultado = await loginUsuario(loginForm.usuario.value.trim(), loginForm.contrasena.value);
        localStorage.setItem("token", resultado.data.token);
        localStorage.setItem("usuario", JSON.stringify(resultado.data.usuario));
        iniciarAplicacion();
        mostrarMensaje("Bienvenido al sistema");
    } catch (error) { manejarError(error); }
});

const iniciarAplicacion = async () => {
    try {
        await validarSesion();
        loginContent.classList.add("hidden");
        appContent.classList.remove("hidden");
        mostrarSeccion("inicio");
    } catch (error) {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        loginContent.classList.remove("hidden");
        appContent.classList.add("hidden");
    }
};

document.getElementById("logout-btn").addEventListener("click", async () => {
    try { await logoutUsuario(); } catch (error) { console.error(error); }
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    appContent.classList.add("hidden");
    loginContent.classList.remove("hidden");
    loginForm.reset();
    mostrarMensaje("Sesión cerrada correctamente");
});

if (obtenerToken()) iniciarAplicacion();

// MESAS
const cargarMesas = async () => {
    try {
        const resultado = await consultarMesas();
        mesasDatos = resultado.data || [];
        const tabla = document.getElementById("mesas-table");
        limpiarTabla(tabla, 5);
        if (mesasDatos.length === 0) return;
        tabla.querySelector("tbody").textContent = "";
        mesasDatos.forEach((mesa, i) => {
            const botones = [
                crearBoton("Editar", () => editarMesa(mesa)),
                crearBoton("Estado", () => cambiarEstadoDeMesa(mesa), "btn-secondary")
            ];
            agregarFila(tabla, [i + 1, mesa.numero, mesa.capacidad, mesa.estado.replaceAll("_", " ")], botones);
        });
    } catch (error) { manejarError(error); }
};

const editarMesa = (mesa) => {
    idMesa = mesa.id;
    mesaForm.numero.value = mesa.numero;
    mesaForm.capacidad.value = mesa.capacidad;
    mesaForm.estado.value = mesa.estado;
    mesaForm.numero.disabled = true;
    document.getElementById("mesa-form-title").textContent = "Editar mesa";
    mostrarFormulario("mesa-form-content");
};

const cambiarEstadoDeMesa = async (mesa) => {
    const estados = ["disponible", "reservada", "ocupada", "fuera_servicio"];
    const actual = estados.indexOf(mesa.estado);
    const siguiente = estados[(actual + 1) % estados.length];
    if (!confirm("¿Cambiar el estado de " + mesa.numero + " a " + siguiente.replaceAll("_", " ") + "?")) return;
    try {
        const resultado = await cambiarEstadoMesa(mesa.id, siguiente);
        mostrarMensaje(resultado.message);
        cargarMesas();
    } catch (error) { manejarError(error); }
};

document.getElementById("nueva-mesa-btn").addEventListener("click", () => {
    idMesa = null; mesaForm.reset(); mesaForm.numero.disabled = false;
    document.getElementById("mesa-form-title").textContent = "Registrar mesa";
    mostrarFormulario("mesa-form-content");
});

mesaForm.addEventListener("reset", () => { ocultarFormulario("mesa-form-content"); idMesa = null; });
mesaForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const mesa = { numero: mesaForm.numero.value.trim(), capacidad: Number(mesaForm.capacidad.value), estado: mesaForm.estado.value };
    try {
        const resultado = await guardarMesa(mesa, idMesa);
        mostrarMensaje(resultado.message); mesaForm.reset(); cargarMesas();
    } catch (error) { manejarError(error); }
});

// RESERVAS
const cargarReservas = async (filtros = {}) => {
    try {
        const resultado = await consultarReservas(filtros);
        const reservas = resultado.data || [];
        const tabla = document.getElementById("reservas-table");
        limpiarTabla(tabla, 9);
        if (reservas.length === 0) return;
        tabla.querySelector("tbody").textContent = "";
        reservas.forEach((reserva, i) => {
            const mesa = reserva.mesa ? reserva.mesa.numero : reserva.mesa_id;
            const botones = [
                crearBoton("Editar", () => editarReserva(reserva)),
                crearBoton("Estado", () => cambiarEstadoDeReserva(reserva), "btn-secondary"),
                crearBoton("Cancelar", () => cancelarReservaDesdeTabla(reserva.id), "btn-secondary")
            ];
            agregarFila(tabla, [i + 1, reserva.nombre_cliente, reserva.telefono_cliente, reserva.cantidad_personas,
                reserva.fecha, String(reserva.hora).substring(0, 5), mesa, reserva.estado], botones);
        });
    } catch (error) { manejarError(error); }
};

const cargarMesasEnSelect = async (select) => {
    const resultado = await consultarMesas();
    mesasDatos = resultado.data || [];
    llenarSelect(select, mesasDatos.filter((mesa) => mesa.estado !== "fuera_servicio"),
        "numero", "id", "Seleccione una mesa");
};

const editarReserva = async (reserva) => {
    try {
        idReserva = reserva.id;
        reservaForm.nombre_cliente.value = reserva.nombre_cliente;
        reservaForm.telefono_cliente.value = reserva.telefono_cliente;
        reservaForm.cantidad_personas.value = reserva.cantidad_personas;
        reservaForm.fecha.value = reserva.fecha;
        reservaForm.hora.value = String(reserva.hora).substring(0, 5);
        reservaForm.observaciones.value = reserva.observaciones || "";
        await cargarMesasEnSelect(reservaForm.mesa_id);
        reservaForm.mesa_id.value = reserva.mesa_id;
        document.getElementById("reserva-form-title").textContent = "Editar reserva";
        mostrarFormulario("reserva-form-content");
    } catch (error) { manejarError(error); }
};

document.getElementById("nueva-reserva-btn").addEventListener("click", async () => {
    try {
        idReserva = null; reservaForm.reset();
        await cargarMesasEnSelect(reservaForm.mesa_id);
        document.getElementById("reserva-form-title").textContent = "Registrar reserva";
        mostrarFormulario("reserva-form-content");
    } catch (error) { manejarError(error); }
});

reservaForm.addEventListener("reset", () => { ocultarFormulario("reserva-form-content"); idReserva = null; });
reservaForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const reserva = {
        nombre_cliente: reservaForm.nombre_cliente.value.trim(),
        telefono_cliente: reservaForm.telefono_cliente.value.trim(),
        cantidad_personas: Number(reservaForm.cantidad_personas.value),
        fecha: reservaForm.fecha.value,
        hora: reservaForm.hora.value,
        mesa_id: Number(reservaForm.mesa_id.value),
        observaciones: reservaForm.observaciones.value.trim()
    };
    try {
        const resultado = await guardarReserva(reserva, idReserva);
        mostrarMensaje(resultado.message); reservaForm.reset(); cargarReservas();
    } catch (error) { manejarError(error); }
});

const cambiarEstadoDeReserva = async (reserva) => {
    const estados = ["pendiente", "confirmada", "finalizada"];
    const estado = prompt("Escriba el nuevo estado: pendiente, confirmada o finalizada", reserva.estado);
    if (!estado || !estados.includes(estado)) { if (estado) mostrarMensaje("Estado no válido", true); return; }
    try {
        const resultado = await cambiarEstadoReserva(reserva.id, estado);
        mostrarMensaje(resultado.message); cargarReservas();
    } catch (error) { manejarError(error); }
};

const cancelarReservaDesdeTabla = async (id) => {
    if (!confirm("¿Desea cancelar esta reserva?")) return;
    try {
        const resultado = await cancelarReserva(id);
        mostrarMensaje(resultado.message); cargarReservas();
    } catch (error) { manejarError(error); }
};

document.getElementById("buscar-reservas-btn").addEventListener("click", () => {
    cargarReservas({
        fecha: document.getElementById("filtro-fecha").value,
        cliente: document.getElementById("filtro-cliente").value.trim(),
        estado: document.getElementById("filtro-reserva-estado").value
    });
});
document.getElementById("limpiar-reservas-btn").addEventListener("click", () => {
    document.getElementById("filtro-fecha").value = "";
    document.getElementById("filtro-cliente").value = "";
    document.getElementById("filtro-reserva-estado").value = "";
    cargarReservas();
});

// PRODUCTOS
const cargarCategorias = async () => {
    try {
        const resultado = await consultarCategorias();
        categoriasDatos = resultado.data || [];
        llenarSelect(document.getElementById("filtro-categoria"), categoriasDatos, "nombre", "id", "Todas las categorías");
        llenarSelect(productoForm.categoria_id, categoriasDatos, "nombre", "id", "Seleccione categoría");
    } catch (error) { manejarError(error); }
};

const cargarProductos = async (filtros = {}) => {
    try {
        const resultado = await consultarProductos(filtros);
        productosDatos = resultado.data || [];
        const tabla = document.getElementById("productos-table");
        limpiarTabla(tabla, 6);
        if (productosDatos.length === 0) return;
        tabla.querySelector("tbody").textContent = "";
        productosDatos.forEach((producto, i) => {
            const categoria = producto.categoria ? producto.categoria.nombre : producto.categoria_id;
            const botones = [
                crearBoton("Editar", () => editarProducto(producto)),
                crearBoton("Eliminar", () => borrarProducto(producto.id), "btn-secondary")
            ];
            agregarFila(tabla, [i + 1, producto.nombre, categoria, formatoMoneda(producto.precio),
                producto.disponible ? "Sí" : "No"], botones);
        });
    } catch (error) { manejarError(error); }
};

const formatoMoneda = (valor) => "$ " + Number(valor || 0).toLocaleString("es-CO");

const editarProducto = (producto) => {
    idProducto = producto.id;
    productoForm.nombre.value = producto.nombre;
    productoForm.descripcion.value = producto.descripcion || "";
    productoForm.precio.value = producto.precio;
    productoForm.categoria_id.value = producto.categoria_id;
    productoForm.disponible.value = producto.disponible ? "true" : "false";
    document.getElementById("producto-form-title").textContent = "Editar producto";
    mostrarFormulario("producto-form-content");
};

document.getElementById("nuevo-producto-btn").addEventListener("click", async () => {
    try {
        idProducto = null; productoForm.reset();
        await cargarCategorias();
        document.getElementById("producto-form-title").textContent = "Registrar producto";
        mostrarFormulario("producto-form-content");
    } catch (error) { manejarError(error); }
});

productoForm.addEventListener("reset", () => { ocultarFormulario("producto-form-content"); idProducto = null; });
productoForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const producto = {
        nombre: productoForm.nombre.value.trim(),
        descripcion: productoForm.descripcion.value.trim(),
        precio: Number(productoForm.precio.value),
        categoria_id: Number(productoForm.categoria_id.value),
        disponible: productoForm.disponible.value === "true"
    };
    try {
        const resultado = await guardarProducto(producto, idProducto);
        mostrarMensaje(resultado.message); productoForm.reset(); cargarProductos();
    } catch (error) { manejarError(error); }
});

const borrarProducto = async (id) => {
    if (!confirm("¿Está seguro de eliminar este producto?")) return;
    try {
        const resultado = await eliminarProducto(id);
        mostrarMensaje(resultado.message); cargarProductos();
    } catch (error) { manejarError(error); }
};

document.getElementById("buscar-productos-btn").addEventListener("click", () => {
    const categoria = document.getElementById("filtro-categoria").value;
    const disponible = document.getElementById("filtro-disponible").value;
    cargarProductos({ categoria_id: categoria, disponible: disponible });
});

// PEDIDOS
const agregarLineaPedido = () => {
    const contenedor = document.getElementById("pedido-lineas");
    const linea = document.createElement("div");
    linea.className = "pedido-linea";
    const select = document.createElement("select");
    select.className = "producto-linea";
    select.required = true;
    llenarSelect(select, productosDatos.filter((p) => p.disponible), "nombre", "id", "Producto");
    const cantidad = document.createElement("input");
    cantidad.type = "number"; cantidad.min = "1"; cantidad.value = "1"; cantidad.className = "cantidad-linea";
    const quitar = crearBoton("X", () => linea.remove());
    linea.appendChild(select); linea.appendChild(cantidad); linea.appendChild(quitar);
    contenedor.appendChild(linea);
};

document.getElementById("nuevo-pedido-btn").addEventListener("click", async () => {
    try {
        const resultado = await consultarProductos({ disponible: "1" });
        productosDatos = resultado.data || [];
        const mesasResultado = await consultarMesas();
        const mesasPedido = (mesasResultado.data || []).filter((m) => m.estado !== "disponible" && m.estado !== "fuera_servicio");
        llenarSelect(pedidoForm.mesa_id, mesasPedido, "numero", "id", "Seleccione mesa ocupada o reservada");
        document.getElementById("pedido-lineas").textContent = "";
        agregarLineaPedido();
        mostrarFormulario("pedido-form-content");
    } catch (error) { manejarError(error); }
});

document.getElementById("agregar-linea-btn").addEventListener("click", agregarLineaPedido);
pedidoForm.addEventListener("reset", () => ocultarFormulario("pedido-form-content"));
pedidoForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const lineas = [];
    document.querySelectorAll("#pedido-lineas .pedido-linea").forEach((fila) => {
        lineas.push({
            producto_id: Number(fila.querySelector(".producto-linea").value),
            cantidad: Number(fila.querySelector(".cantidad-linea").value)
        });
    });
    try {
        const resultado = await crearPedido({ mesa_id: Number(pedidoForm.mesa_id.value), productos: lineas });
        mostrarMensaje(resultado.message); pedidoForm.reset(); cargarPedidos();
    } catch (error) { manejarError(error); }
});

const cargarPedidos = async () => {
    try {
        const estado = document.getElementById("filtro-pedido-estado").value;
        const resultado = await consultarPedidos(estado);
        const pedidos = resultado.data || [];
        const tabla = document.getElementById("pedidos-table");
        limpiarTabla(tabla, 8);
        if (pedidos.length === 0) return;
        tabla.querySelector("tbody").textContent = "";
        pedidos.forEach((pedido, i) => {
            const mesa = pedido.mesa ? pedido.mesa.numero : pedido.mesa_id;
            const botones = [
                crearBoton("Detalle", () => verDetallePedido(pedido.id)),
                crearBoton("Estado", () => actualizarEstadoPedido(pedido), "btn-secondary")
            ];
            const cantidad = (pedido.detalles || []).reduce((total, d) => total + Number(d.cantidad), 0);
            agregarFila(tabla, [i + 1, mesa, pedido.fecha, String(pedido.hora).substring(0, 5),
                cantidad, formatoMoneda(pedido.total), pedido.estado.replaceAll("_", " ")], botones);
        });
    } catch (error) { manejarError(error); }
};

const verDetallePedido = async (id) => {
    try {
        const resultado = await consultarPedido(id);
        const pedido = resultado.data;
        const detalle = document.getElementById("pedido-detalle");
        detalle.textContent = "";

        const titulo = document.createElement("h3");
        titulo.textContent = "Detalle del pedido #" + pedido.id + " - " + pedido.estado.replaceAll("_", " ");
        detalle.appendChild(titulo);

        (pedido.detalles || []).forEach((item) => {
            const fila = document.createElement("div");
            fila.className = "detail-line";
            const nombre = document.createElement("span");
            nombre.textContent = item.nombre_producto + " (" + formatoMoneda(item.precio_unitario) + ")";
            const cantidad = document.createElement("input");
            cantidad.type = "number"; cantidad.min = "1"; cantidad.value = item.cantidad;
            cantidad.className = "detalle-cantidad";
            cantidad.style.width = "75px";
            const subtotal = document.createElement("span");
            subtotal.textContent = formatoMoneda(item.subtotal);
            fila.appendChild(nombre); fila.appendChild(cantidad); fila.appendChild(subtotal);

            if (["pendiente", "en_preparacion"].includes(pedido.estado)) {
                fila.appendChild(crearBoton("Actualizar", async () => {
                    try {
                        const r = await modificarCantidadPedido(pedido.id, item.id, Number(cantidad.value));
                        mostrarMensaje(r.message); verDetallePedido(pedido.id); cargarPedidos();
                    } catch (error) { manejarError(error); }
                }));
                fila.appendChild(crearBoton("Quitar", async () => {
                    if (!confirm("¿Quitar este producto del pedido?")) return;
                    try {
                        const r = await quitarProductoPedido(pedido.id, item.id);
                        mostrarMensaje(r.message); verDetallePedido(pedido.id); cargarPedidos();
                    } catch (error) { manejarError(error); }
                }, "btn-secondary"));
            }
            detalle.appendChild(fila);
        });

        const total = document.createElement("strong");
        total.textContent = "Total: " + formatoMoneda(pedido.total);
        detalle.appendChild(total);

        if (["pendiente", "en_preparacion"].includes(pedido.estado)) {
            const separador = document.createElement("hr");
            detalle.appendChild(separador);
            const tituloAgregar = document.createElement("h4");
            tituloAgregar.textContent = "Agregar productos al pedido";
            detalle.appendChild(tituloAgregar);

            const selector = document.createElement("select");
            selector.id = "producto-agregar-pedido";
            llenarSelect(selector, productosDatos.filter((p) => p.disponible), "nombre", "id", "Seleccione producto");
            const cantidad = document.createElement("input");
            cantidad.type = "number"; cantidad.min = "1"; cantidad.value = "1";
            cantidad.id = "cantidad-agregar-pedido";
            const botonAgregar = crearBoton("Agregar producto", async () => {
                try {
                    const productoId = Number(selector.value);
                    const cantidadValor = Number(cantidad.value);
                    const r = await agregarProductosPedido(pedido.id, [{ producto_id: productoId, cantidad: cantidadValor }]);
                    mostrarMensaje(r.message); verDetallePedido(pedido.id); cargarPedidos();
                } catch (error) { manejarError(error); }
            });
            detalle.appendChild(selector);
            detalle.appendChild(cantidad);
            detalle.appendChild(botonAgregar);
        }
        detalle.classList.remove("hidden");
    } catch (error) { manejarError(error); }
};

const actualizarEstadoPedido = async (pedido) => {
    const estados = ["pendiente", "en_preparacion", "entregado", "pagado", "cancelado"];
    const estado = prompt("Nuevo estado: " + estados.join(", "), pedido.estado);
    if (!estado || !estados.includes(estado)) { if (estado) mostrarMensaje("Estado no válido", true); return; }
    try {
        const resultado = await cambiarEstadoPedido(pedido.id, estado);
        mostrarMensaje(resultado.message); cargarPedidos();
    } catch (error) { manejarError(error); }
};

document.getElementById("buscar-pedidos-btn").addEventListener("click", cargarPedidos);

// RESUMEN
const cargarResumen = async () => {
    try {
        const resultados = await Promise.all([consultarMesas(), consultarReservas(), consultarProductos(), consultarPedidos()]);
        document.getElementById("total-mesas").textContent = (resultados[0].data || []).length;
        document.getElementById("total-reservas").textContent = (resultados[1].data || []).length;
        document.getElementById("total-productos").textContent = (resultados[2].data || []).length;
        document.getElementById("total-pedidos").textContent = (resultados[3].data || []).length;
    } catch (error) { manejarError(error); }
};
