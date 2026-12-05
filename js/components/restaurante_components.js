const ESTADOS_VISUALES = {
    "disponible": "ok", "confirmada": "ok", "entregado": "ok", "pagado": "ok", "sí": "ok",
    "pendiente": "warn", "ocupada": "warn",
    "reservada": "info", "en preparacion": "info", "en preparación": "info",
    "finalizada": "",
    "cancelada": "bad", "cancelado": "bad", "fuera servicio": "bad", "fuera de servicio": "bad", "no": "bad"
};

const crearCelda = (contenido) => {
    const celda = document.createElement("td");
    const texto = contenido === null || contenido === undefined ? "" : String(contenido);
    const clave = texto.toLowerCase();
    if (Object.hasOwn(ESTADOS_VISUALES, clave)) {
        const badge = document.createElement("span");
        badge.className = "badge-state " + ESTADOS_VISUALES[clave];
        badge.textContent = texto;
        celda.appendChild(badge);
    } else {
        celda.textContent = texto;
    }
    return celda;
};

const crearBoton = (texto, evento, clase = "") => {
    const boton = document.createElement("button");
    boton.textContent = texto;
    if (clase) boton.className = clase;
    boton.addEventListener("click", evento);
    return boton;
};

const agregarFila = (tabla, valores, botones = []) => {
    const tbody = tabla.querySelector("tbody");
    const fila = document.createElement("tr");
    valores.forEach((valor) => fila.appendChild(crearCelda(valor)));
    const acciones = document.createElement("td");
    botones.forEach((boton) => acciones.appendChild(boton));
    fila.appendChild(acciones);
    tbody.appendChild(fila);
};

const limpiarTabla = (tabla, columnas, mensaje = "No hay datos registrados") => {
    const tbody = tabla.querySelector("tbody");
    tbody.textContent = "";
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = columnas;
    celda.textContent = mensaje;
    fila.appendChild(celda);
    tbody.appendChild(fila);
};

const llenarSelect = (select, datos, texto, valor, primero = null) => {
    select.textContent = "";
    if (primero) {
        const opcion = document.createElement("option");
        opcion.value = "";
        opcion.textContent = primero;
        select.appendChild(opcion);
    }
    datos.forEach((item) => {
        const opcion = document.createElement("option");
        opcion.value = item[valor];
        opcion.textContent = item[texto];
        select.appendChild(opcion);
    });
};

const mostrarEstado = (estado) => {
    const span = document.createElement("span");
    span.className = "badge-state";
    span.textContent = (estado || "").replaceAll("_", " ");
    return span;
};
