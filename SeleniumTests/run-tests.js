const fs = require("fs");
const path = require("path");
const { Builder, By, until } = require("selenium-webdriver");
const chrome = require("selenium-webdriver/chrome");

const BASE_DIR = __dirname;
const SCREENSHOTS_DIR = path.join(BASE_DIR, "screenshots");
const REPORTS_DIR = path.join(BASE_DIR, "reports");

function findIndexHtml(startDir) {
  const candidates = [
    path.join(startDir, "..", "WebAppCrud", "WebAppCrud", "index.html"),
    path.join(startDir, "..", "WebAppCrud", "index.html")
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return "file:///" + path.resolve(p).replace(/\\/g, "/");
  }
  throw new Error("No se encontro index.html en WebAppCrud.");
}

function ensureDirs() {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
}

async function takeShot(driver, fileName) {
  const base64 = await driver.takeScreenshot();
  const fullPath = path.join(SCREENSHOTS_DIR, fileName);
  fs.writeFileSync(fullPath, Buffer.from(base64, "base64"));
  return `../screenshots/${fileName}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function resetAppState(driver, loginUrl) {
  await driver.get(loginUrl);
  await driver.executeScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await driver.navigate().refresh();
}

async function loginValid(driver, loginUrl) {
  await resetAppState(driver, loginUrl);
  await driver.findElement(By.id("username")).sendKeys("admin");
  await driver.findElement(By.id("password")).sendKeys("Admin123*");
  await driver.findElement(By.id("btnLogin")).click();
  await driver.wait(until.elementLocated(By.id("itemForm")), 8000);
}

async function createItem(driver, { name, category, stock, price }) {
  const nameEl = await driver.findElement(By.id("itemName"));
  const catEl = await driver.findElement(By.id("itemCategory"));
  const stockEl = await driver.findElement(By.id("itemStock"));
  const priceEl = await driver.findElement(By.id("itemPrice"));

  await nameEl.clear();
  if (name !== "") await nameEl.sendKeys(name);

  await catEl.sendKeys(category || "-- Seleccione --");

  await stockEl.clear();
  if (stock !== "" && stock !== null && stock !== undefined) {
    await stockEl.sendKeys(String(stock));
  }

  await priceEl.clear();
  if (price !== "" && price !== null && price !== undefined) {
    await priceEl.sendKeys(String(price));
  }

  await driver.findElement(By.id("btnSave")).click();
}

async function runAllTests() {
  ensureDirs();
  const loginUrl = findIndexHtml(BASE_DIR);
  const results = [];

  const options = new chrome.Options();
  options.addArguments("--start-maximized");

  const driver = await new Builder()
    .forBrowser("chrome")
    .setChromeOptions(options)
    .build();

  async function recordCase(hu, nombre, tipo, fn) {
    const safeName = `${String(results.length + 1).padStart(2, "0")}_${hu}_${tipo.replace(/\s+/g, "")}.png`;
    let status = "PASSED";
    let detail = "Ejecutado correctamente.";
    let shotRel = "";

    try {
      detail = await fn();
      shotRel = await takeShot(driver, safeName);
    } catch (err) {
      status = "FAILED";
      detail = err && err.message ? err.message : String(err);
      try {
        shotRel = await takeShot(driver, `FAIL_${safeName}`);
      } catch {}
    }

    results.push({
      hu,
      nombre,
      tipo,
      status,
      detail,
      screenshot: shotRel,
      timestamp: new Date().toLocaleString()
    });
    console.log(`[${status}] ${hu} - ${tipo}: ${nombre} -> ${detail}`);
  }

  try {
    await recordCase("HU-01", "Login con credenciales validas", "Camino feliz", async () => {
      await loginValid(driver, loginUrl);
      const formVisible = await driver.findElement(By.id("itemForm")).isDisplayed();
      if (!formVisible) throw new Error("No se cargo el formulario CRUD.");
      return "Sesion iniciada y redirigido a dashboard.html.";
    });

    await recordCase("HU-01", "Login con campos vacios", "Prueba negativa", async () => {
      await resetAppState(driver, loginUrl);
      await driver.findElement(By.id("btnLogin")).click();
      const errText = await driver.findElement(By.id("loginError")).getText();
      if (!errText.includes("Debe ingresar")) throw new Error(`Mensaje inesperado: ${errText}`);
      return `Bloqueado correctamente: "${errText}"`;
    });

    await recordCase("HU-01", "Login con usuario en limite maximo (20 chars)", "Prueba de limites", async () => {
      await resetAppState(driver, loginUrl);
      const user20 = "u".repeat(20);
      await driver.findElement(By.id("username")).sendKeys(user20);
      await driver.findElement(By.id("password")).sendKeys("Admin123*");
      await driver.findElement(By.id("btnLogin")).click();
      const errText = await driver.findElement(By.id("loginError")).getText();
      if (!errText.includes("Credenciales invalidas")) {
        throw new Error(`Se esperaba rechazo por credencial invalida en limite 20, got: ${errText}`);
      }
      return `Validado limite de 20 caracteres: "${errText}"`;
    });

    await recordCase("HU-02", "Crear componente valido (RTX 4060 Ti)", "Camino feliz", async () => {
      await loginValid(driver, loginUrl);
      await createItem(driver, { name: "RTX 4060 Ti", category: "GPU", stock: 15, price: 450 });
      const tableText = await driver.findElement(By.id("itemsTableBody")).getText();
      if (!tableText.includes("RTX 4060 Ti")) throw new Error("El componente no aparecio en la tabla.");
      return "Componente creado y listado correctamente.";
    });

    await recordCase("HU-02", "Crear componente con nombre vacio", "Prueba negativa", async () => {
      await loginValid(driver, loginUrl);
      await createItem(driver, { name: "", category: "CPU", stock: 10, price: 250 });
      const errText = await driver.findElement(By.id("formError")).getText();
      if (!errText) throw new Error("No se mostro mensaje de error al enviar nombre vacio.");
      return `Rechazado correctamente: "${errText}"`;
    });

    await recordCase("HU-02", "Crear componente en limite superior (Stock 500, Precio 10000)", "Prueba de limites", async () => {
      await loginValid(driver, loginUrl);
      await createItem(driver, { name: "SSD NVMe 2TB", category: "Almacenamiento", stock: 500, price: 10000 });
      const tableText = await driver.findElement(By.id("itemsTableBody")).getText();
      if (!tableText.includes("SSD NVMe 2TB") || !tableText.includes("500") || !tableText.includes("10000.00")) {
        throw new Error("No se guardaron los valores en el limite superior.");
      }
      return "Valores limite aceptados correctamente (Stock 500, Precio 10000.00).";
    });

    await recordCase("HU-03", "Buscar componente existente por nombre", "Camino feliz", async () => {
      await loginValid(driver, loginUrl);
      await createItem(driver, { name: "Ryzen 7 5700X", category: "CPU", stock: 8, price: 190 });
      await createItem(driver, { name: "DDR4 32GB Kit", category: "RAM", stock: 20, price: 95 });
      const searchEl = await driver.findElement(By.id("searchInput"));
      await searchEl.clear();
      await searchEl.sendKeys("Ryzen");
      const tableText = await driver.findElement(By.id("itemsTableBody")).getText();
      if (!tableText.includes("Ryzen 7 5700X") || tableText.includes("DDR4 32GB Kit")) {
        throw new Error("El filtro de busqueda no mostro unicamente la coincidencia.");
      }
      return "Busqueda filtro correctamente 'Ryzen 7 5700X'.";
    });

    await recordCase("HU-03", "Buscar registro inexistente", "Prueba negativa", async () => {
      await loginValid(driver, loginUrl);
      const searchEl = await driver.findElement(By.id("searchInput"));
      await searchEl.clear();
      await searchEl.sendKeys("ComponenteFantasma999");
      const emptyEl = await driver.findElement(By.id("emptyState")).getText();
      if (!emptyEl.includes("No hay registros")) throw new Error(`Estado vacio inesperado: ${emptyEl}`);
      return `Mostro estado vacio controlado: "${emptyEl}"`;
    });

    await recordCase("HU-03", "Buscar con cadena de 40 caracteres", "Prueba de limites", async () => {
      await loginValid(driver, loginUrl);
      const q40 = "A".repeat(40);
      const searchEl = await driver.findElement(By.id("searchInput"));
      await searchEl.clear();
      await searchEl.sendKeys(q40);
      const tableText = await driver.findElement(By.id("itemsTableBody")).getText();
      if (!tableText) throw new Error("La tabla quedo vacia sin mensaje tras buscar 40 caracteres.");
      return "Busqueda de 40 caracteres ejecutada sin errores.";
    });

    await recordCase("HU-04", "Editar componente existente con datos validos", "Camino feliz", async () => {
      await loginValid(driver, loginUrl);
      await createItem(driver, { name: "RX 5700 XT", category: "GPU", stock: 5, price: 220 });
      await driver.findElement(By.css(".btn-edit")).click();
      const stockEl = await driver.findElement(By.id("itemStock"));
      await stockEl.clear();
      await stockEl.sendKeys("12");
      await driver.findElement(By.id("btnSave")).click();
      const tableText = await driver.findElement(By.id("itemsTableBody")).getText();
      if (!tableText.includes("12")) throw new Error("El stock actualizado no se reflejo en la tabla.");
      return "Componente editado y actualizado a Stock 12.";
    });

    await recordCase("HU-04", "Intentar actualizar con stock fuera de rango (0)", "Prueba negativa", async () => {
      await loginValid(driver, loginUrl);
      await createItem(driver, { name: "Fuente 750W", category: "CPU", stock: 6, price: 110 });
      await driver.findElement(By.css(".btn-edit")).click();
      const stockEl = await driver.findElement(By.id("itemStock"));
      await stockEl.clear();
      await stockEl.sendKeys("0");
      await driver.findElement(By.id("btnSave")).click();
      const errText = await driver.findElement(By.id("formError")).getText();
      if (!errText.includes("1 y 500")) throw new Error(`Error esperado por stock 0, got: "${errText}"`);
      return `Actualizacion rechazada correctamente: "${errText}"`;
    });

    await recordCase("HU-04", "Actualizar nombre al limite minimo (2 caracteres)", "Prueba de limites", async () => {
      await loginValid(driver, loginUrl);
      await createItem(driver, { name: "Monitor 24", category: "GPU", stock: 4, price: 180 });
      await driver.findElement(By.css(".btn-edit")).click();
      const nameEl = await driver.findElement(By.id("itemName"));
      await nameEl.clear();
      await nameEl.sendKeys("PC");
      await driver.findElement(By.id("btnSave")).click();
      const tableText = await driver.findElement(By.id("itemsTableBody")).getText();
      if (!tableText.includes("PC")) throw new Error("No se guardo el nombre de 2 caracteres.");
      return "Nombre de 2 caracteres guardado correctamente.";
    });

    await recordCase("HU-05", "Eliminar componente confirmando alerta", "Camino feliz", async () => {
      await loginValid(driver, loginUrl);
      await createItem(driver, { name: "Cooler 360mm", category: "CPU", stock: 9, price: 130 });
      await driver.findElement(By.css(".btn-delete")).click();
      await driver.wait(until.alertIsPresent(), 5000);
      const alert = await driver.switchTo().alert();
      await alert.accept();
      const tableText = await driver.findElement(By.id("itemsTableBody")).getText();
      if (tableText.includes("Cooler 360mm")) throw new Error("El registro no fue eliminado.");
      return "Registro eliminado correctamente tras confirmar.";
    });

    await recordCase("HU-05", "Cancelar eliminacion de un componente", "Prueba negativa", async () => {
      await loginValid(driver, loginUrl);
      await createItem(driver, { name: "NVMe 1TB", category: "Almacenamiento", stock: 14, price: 85 });
      await driver.findElement(By.css(".btn-delete")).click();
      await driver.wait(until.alertIsPresent(), 5000);
      const alert = await driver.switchTo().alert();
      await alert.dismiss();
      const tableText = await driver.findElement(By.id("itemsTableBody")).getText();
      if (!tableText.includes("NVMe 1TB")) throw new Error("El registro se elimino a pesar de cancelar.");
      return "Eliminacion cancelada; el registro se mantuvo intacto.";
    });

    await recordCase("HU-05", "Eliminar ultimo registro y verificar estado vacio", "Prueba de limites", async () => {
      await loginValid(driver, loginUrl);
      await createItem(driver, { name: "RAM 16GB", category: "RAM", stock: 1, price: 50 });
      await driver.findElement(By.css(".btn-delete")).click();
      await driver.wait(until.alertIsPresent(), 5000);
      await driver.switchTo().alert().accept();
      const emptyText = await driver.findElement(By.id("emptyState")).getText();
      if (!emptyText.includes("No hay registros")) throw new Error("No se mostro el estado vacio.");
      return `Ultimo registro eliminado y estado vacio mostrado: "${emptyText}"`;
    });
  } finally {
    await driver.quit();
  }

  const passed = results.filter((r) => r.status === "PASSED").length;
  const failed = results.length - passed;

  const rowsHtml = results
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.hu)}</td>
        <td>${escapeHtml(r.tipo)}</td>
        <td>${escapeHtml(r.nombre)}</td>
        <td style="font-weight:bold;color:${r.status === "PASSED" ? "#15803d" : "#b91c1c"}">${escapeHtml(r.status)}</td>
        <td>${escapeHtml(r.detail)}</td>
        <td>${r.screenshot ? `<a href="${escapeHtml(r.screenshot)}" target="_blank">Ver captura</a>` : "N/A"}</td>
        <td>${escapeHtml(r.timestamp)}</td>
      </tr>`
    )
    .join("\n");

  const reportHtml = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Reporte de Pruebas Selenium</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 24px; background: #f8fafc; color: #0f172a; }
    .summary { display: flex; gap: 16px; margin-bottom: 20px; }
    .card { background: #fff; padding: 14px 20px; border-radius: 8px; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
    table { width: 100%; border-collapse: collapse; background: #fff; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 13px; }
    th { background: #1e293b; color: #fff; }
  </style>
</head>
<body>
  <h1>Reporte de Ejecucion - Pruebas Automatizadas con Selenium</h1>
  <div class="summary">
    <div class="card"><strong>Total:</strong> ${results.length}</div>
    <div class="card"><strong>Pasaron:</strong> ${passed}</div>
    <div class="card"><strong>Fallaron:</strong> ${failed}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>HU</th>
        <th>Tipo de prueba</th>
        <th>Escenario</th>
        <th>Estado</th>
        <th>Detalle</th>
        <th>Captura</th>
        <th>Fecha/Hora</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
</body>
</html>`;

  const reportPath = path.join(REPORTS_DIR, "reporte.html");
  fs.writeFileSync(reportPath, reportHtml, "utf8");
  console.log(`\nReporte HTML generado en: ${reportPath}`);
}

runAllTests().catch((e) => {
  console.error("Error general en la ejecucion:", e);
  process.exit(1);
});
