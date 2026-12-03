const USER_VALIDO = "admin";
const PASS_VALIDA = "Admin123*";
const STORAGE_KEY = "crud_componentes_items";
const SESSION_KEY = "crud_sesion_activa";

function getItems() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveItems(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const user = document.getElementById("username").value.trim();
    const pass = document.getElementById("password").value;
    const errorBox = document.getElementById("loginError");

    if (!user || !pass) {
      errorBox.textContent = "Debe ingresar usuario y contrasena.";
      return;
    }
    if (user.length > 20 || pass.length > 25) {
      errorBox.textContent = "Excede la longitud maxima permitida.";
      return;
    }
    if (user !== USER_VALIDO || pass !== PASS_VALIDA) {
      errorBox.textContent = "Credenciales invalidas.";
      return;
    }

    sessionStorage.setItem(SESSION_KEY, "true");
    window.location.href = "dashboard.html";
  });
}

const itemForm = document.getElementById("itemForm");
if (itemForm) {
  if (sessionStorage.getItem(SESSION_KEY) !== "true") {
    window.location.href = "index.html";
  }

  const tbody = document.getElementById("itemsTableBody");
  const errorBox = document.getElementById("formError");
  const searchInput = document.getElementById("searchInput");

  function renderTable(filterText = "") {
    const q = filterText.trim().toLowerCase();
    const items = getItems().filter(
      (i) =>
        !q ||
        i.name.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q)
    );

    tbody.innerHTML = "";
    if (items.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="5" id="emptyState">No hay registros para mostrar.</td></tr>';
      return;
    }

    items.forEach((item) => {
      const tr = document.createElement("tr");
      tr.dataset.id = item.id;
      tr.innerHTML =
        '<td class="col-name">' +
        item.name +
        '</td><td class="col-category">' +
        item.category +
        '</td><td class="col-stock">' +
        item.stock +
        '</td><td class="col-price">' +
        Number(item.price).toFixed(2) +
        '</td><td><button type="button" class="btn-secondary btn-edit" data-id="' +
        item.id +
        '">Editar</button> <button type="button" class="btn-danger btn-delete" data-id="' +
        item.id +
        '">Eliminar</button></td>';
      tbody.appendChild(tr);
    });
  }

  function resetForm() {
    document.getElementById("itemId").value = "";
    itemForm.reset();
    errorBox.textContent = "";
  }

  itemForm.addEventListener("submit", (e) => {
    e.preventDefault();
    errorBox.textContent = "";

    const id = document.getElementById("itemId").value;
    const name = document.getElementById("itemName").value.trim();
    const category = document.getElementById("itemCategory").value;
    const stock = Number(document.getElementById("itemStock").value);
    const price = Number(document.getElementById("itemPrice").value);

    if (!name || !category || Number.isNaN(stock) || Number.isNaN(price)) {
      errorBox.textContent = "Complete todos los campos obligatorios.";
      return;
    }
    if (name.length < 2 || name.length > 40) {
      errorBox.textContent = "El nombre debe tener entre 2 y 40 caracteres.";
      return;
    }
    if (stock < 1 || stock > 500) {
      errorBox.textContent = "El stock debe estar entre 1 y 500.";
      return;
    }
    if (price < 1 || price > 10000) {
      errorBox.textContent = "El precio debe estar entre 1 y 10000.";
      return;
    }

    const items = getItems();
    if (id) {
      const idx = items.findIndex((x) => x.id === id);
      if (idx !== -1) {
        items[idx] = { id, name, category, stock, price };
      }
    } else {
      items.push({
        id: String(Date.now()) + "_" + Math.floor(Math.random() * 1000),
        name,
        category,
        stock,
        price
      });
    }

    saveItems(items);
    resetForm();
    renderTable(searchInput.value);
  });

  tbody.addEventListener("click", (e) => {
    const target = e.target;
    const id = target.dataset.id;
    if (!id) return;

    const items = getItems();
    if (target.classList.contains("btn-edit")) {
      const item = items.find((x) => x.id === id);
      if (!item) return;
      document.getElementById("itemId").value = item.id;
      document.getElementById("itemName").value = item.name;
      document.getElementById("itemCategory").value = item.category;
      document.getElementById("itemStock").value = item.stock;
      document.getElementById("itemPrice").value = item.price;
      errorBox.textContent = "";
    }

    if (target.classList.contains("btn-delete")) {
      if (!window.confirm("Desea eliminar este registro?")) return;
      saveItems(items.filter((x) => x.id !== id));
      renderTable(searchInput.value);
    }
  });

  document.getElementById("btnCancel").addEventListener("click", resetForm);
  searchInput.addEventListener("input", () => renderTable(searchInput.value));
  document.getElementById("btnClearSearch").addEventListener("click", () => {
    searchInput.value = "";
    renderTable("");
  });
  document.getElementById("btnLogout").addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = "index.html";
  });

  renderTable();
}