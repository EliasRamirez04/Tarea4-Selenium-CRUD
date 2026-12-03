# Tarea 4: Pruebas Automatizadas con Selenium

Aplicación web local (**Login + CRUD de Componentes** desarrollada con HTML, CSS y JavaScript usando `localStorage` y `sessionStorage`) acompañada de una suite de pruebas automatizadas con **Selenium WebDriver** en **Node.js** y Chrome (sin utilizar Selenium IDE).

## Estructura del repositorio
- `WebAppCrud/WebAppCrud/`: Aplicación web (`index.html`, `dashboard.html`, `app.js`).
- `SeleniumTests/run-tests.js`: Script con 15 casos automatizados (5 historias de usuario × camino feliz, prueba negativa y prueba de límites).
- `SeleniumTests/screenshots/`: Capturas de pantalla generadas automáticamente durante la ejecución.
- `SeleniumTests/reports/reporte.html`: Reporte HTML con el resultado de las pruebas.
- `.gitignore`: Exclusión de dependencias locales como `node_modules/`.

## Historias de usuario y casos cubiertos (15 pruebas)
1. **HU-01 – Inicio de sesión:**
   - *Camino feliz:* Inicio de sesión con credenciales válidas y redirección al panel CRUD.
   - *Prueba negativa:* Bloqueo y mensaje de error al enviar campos vacíos.
   - *Prueba de límites:* Validación del límite máximo de 20 caracteres en el usuario.
2. **HU-02 – Crear componente:**
   - *Camino feliz:* Registro de componente válido y visualización en la tabla.
   - *Prueba negativa:* Rechazo al intentar crear con el nombre vacío.
   - *Prueba de límites:* Aceptación en límite superior (`Stock: 500`, `Precio: 10000`).
3. **HU-03 – Consultar y buscar componentes:**
   - *Camino feliz:* Filtrado de registros existentes por nombre.
   - *Prueba negativa:* Visualización de estado vacío controlado al buscar un registro inexistente.
   - *Prueba de límites:* Búsqueda con cadena de 40 caracteres sin errores.
4. **HU-04 – Editar componente:**
   - *Camino feliz:* Actualización válida de datos en tabla y almacenamiento.
   - *Prueba negativa:* Rechazo al intentar guardar stock fuera de rango (`0`).
   - *Prueba de límites:* Guardado de nombre en el límite mínimo (`2` caracteres).
5. **HU-05 – Eliminar componente:**
   - *Camino feliz:* Eliminación del registro tras confirmar la alerta.
   - *Prueba negativa:* Conservación del registro al cancelar la alerta.
   - *Prueba de límites:* Visualización del estado vacío al eliminar el último registro.

## Cómo ejecutar las pruebas
1. Abre una terminal en la carpeta `SeleniumTests`:
   ```bash
   cd SeleniumTests
   npm install
   node run-tests.js
