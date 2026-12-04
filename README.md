# Frontend Restaurante XYZ

Frontend desarrollado con HTML5, CSS3 y JavaScript Vanilla. No utiliza frameworks ni librerías externas.

## Estructura

- `index.html`: estructura y formularios de la aplicación.
- `css/`: estilos generales, formularios, modales y mensajes.
- `js/services/api_services.js`: consumo de las cuatro APIs mediante `fetch`.
- `js/components/restaurante_components.js`: creación dinámica de filas, celdas, botones y listas.
- `js/restaurante.js`: eventos, navegación y lógica de los módulos.

## Puertos del backend

- ms-auth: `http://localhost:8081`
- ms-reservas: `http://localhost:8082`
- ms-productos: `http://localhost:8083`
- ms-pedidos: `http://localhost:8084`

Si los puertos cambian, se modifican al inicio de `js/services/api_services.js`.

## Cómo ejecutar

1. Iniciar los cuatro microservicios del backend.
2. Abrir esta carpeta con Visual Studio Code.
3. Ejecutar `index.html` con Live Server o desde un servidor local.
4. Iniciar sesión con las credenciales configuradas en el backend. En los endpoints de ejemplo aparece `admin` / `admin123`.

## Importante

El token se guarda en `localStorage` y se envía como `Authorization: Bearer <token>` en las peticiones protegidas.

El frontend usa los nombres de rutas y campos encontrados en los archivos `endpoints.http` del backend entregado.
