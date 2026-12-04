// Direcciones de los cuatro microservicios del backend.
const API_AUTH = "http://localhost:8081";
const API_RESERVAS = "http://localhost:8082";
const API_PRODUCTOS = "http://localhost:8083";
const API_PEDIDOS = "http://localhost:8084";

const obtenerToken = () => localStorage.getItem("token");

const peticion = async (url, method = "GET", datos = null, requiereToken = true) => {
    const headers = {};
    if (datos !== null) headers["Content-Type"] = "application/json";
    if (requiereToken && obtenerToken()) headers["Authorization"] = "Bearer " + obtenerToken();

    const opciones = { method: method, headers: headers };
    if (datos !== null) opciones.body = JSON.stringify(datos);

    const response = await fetch(url, opciones);
    let resultado = {};
    try { resultado = await response.json(); } catch (error) { throw new Error("El servidor no devolvió una respuesta JSON"); }

    if (!response.ok || resultado.success === false) {
        throw new Error(resultado.message || "Ocurrió un error en la solicitud");
    }
    return resultado;
};

// AUTENTICACIÓN
const loginUsuario = async (usuario, contrasena) =>
    peticion(API_AUTH + "/auth/login", "POST", { usuario: usuario, contrasena: contrasena }, false);
const validarSesion = async () => peticion(API_AUTH + "/auth/validar");
const logoutUsuario = async () => peticion(API_AUTH + "/auth/logout", "POST");

// MESAS Y RESERVAS
const consultarMesas = async () => peticion(API_RESERVAS + "/mesas");
const guardarMesa = async (mesa, id = null) =>
    peticion(API_RESERVAS + (id ? "/mesas/" + id : "/mesas"), id ? "PUT" : "POST", mesa);
const cambiarEstadoMesa = async (id, estado) =>
    peticion(API_RESERVAS + "/mesas/" + id + "/estado", "PUT", { estado: estado });

const consultarReservas = async (filtros = {}) => {
    const parametros = new URLSearchParams();
    Object.keys(filtros).forEach((clave) => {
        if (filtros[clave]) parametros.append(clave, filtros[clave]);
    });
    const consulta = parametros.toString() ? "?" + parametros.toString() : "";
    return peticion(API_RESERVAS + "/reservas" + consulta);
};
const guardarReserva = async (reserva, id = null) =>
    peticion(API_RESERVAS + (id ? "/reservas/" + id : "/reservas"), id ? "PUT" : "POST", reserva);
const cambiarEstadoReserva = async (id, estado) =>
    peticion(API_RESERVAS + "/reservas/" + id + "/estado", "PUT", { estado: estado });
const cancelarReserva = async (id) =>
    peticion(API_RESERVAS + "/reservas/" + id + "/cancelar", "PUT");

// PRODUCTOS Y CATEGORÍAS
const consultarCategorias = async () => peticion(API_PRODUCTOS + "/categorias");
const consultarProductos = async (filtros = {}) => {
    const parametros = new URLSearchParams();
    Object.keys(filtros).forEach((clave) => {
        if (filtros[clave] !== "") parametros.append(clave, filtros[clave]);
    });
    const consulta = parametros.toString() ? "?" + parametros.toString() : "";
    return peticion(API_PRODUCTOS + "/productos" + consulta);
};
const guardarProducto = async (producto, id = null) =>
    peticion(API_PRODUCTOS + (id ? "/productos/" + id : "/productos"), id ? "PUT" : "POST", producto);
const eliminarProducto = async (id) => peticion(API_PRODUCTOS + "/productos/" + id, "DELETE");

// PEDIDOS
const consultarPedidos = async (estado = "") => {
    const consulta = estado ? "?estado=" + encodeURIComponent(estado) : "";
    return peticion(API_PEDIDOS + "/pedidos" + consulta);
};
const consultarPedido = async (id) => peticion(API_PEDIDOS + "/pedidos/" + id);
const crearPedido = async (pedido) => peticion(API_PEDIDOS + "/pedidos", "POST", pedido);
const cambiarEstadoPedido = async (id, estado) =>
    peticion(API_PEDIDOS + "/pedidos/" + id + "/estado", "PUT", { estado: estado });

const agregarProductosPedido = async (id, productos) =>
    peticion(API_PEDIDOS + "/pedidos/" + id + "/productos", "POST", { productos: productos });
const modificarCantidadPedido = async (id, detalle, cantidad) =>
    peticion(API_PEDIDOS + "/pedidos/" + id + "/productos/" + detalle, "PUT", { cantidad: cantidad });
const quitarProductoPedido = async (id, detalle) =>
    peticion(API_PEDIDOS + "/pedidos/" + id + "/productos/" + detalle, "DELETE");
