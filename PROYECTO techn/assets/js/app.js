const pageBase = location.pathname.includes("/vistas/") ? "../" : "";
const API_PATH = `${pageBase}api/API.php`;

const catalogo = [
  { id: 1, nombre: "Procesador AMD Ryzen 7", precio: 4899, categoria: "Procesadores", color: [22, 93, 255], etiqueta: "Envío gratis" },
  { id: 2, nombre: "GeForce RTX 4070", precio: 18999, categoria: "GPUs", color: [124, 58, 237], etiqueta: "Hot sale" },
  { id: 3, nombre: "Laptop Pro 14", precio: 21999, categoria: "Laptops", color: [255, 77, 79], etiqueta: "Nuevo" },
  { id: 4, nombre: "SSD NVMe 1TB", precio: 1499, categoria: "Almacenamiento", color: [247, 198, 47], etiqueta: "Oferta" },
  { id: 5, nombre: "Kit RAM DDR5 32GB", precio: 2599, categoria: "Memorias", color: [16, 185, 129], etiqueta: "Top ventas" },
  { id: 6, nombre: "Monitor 27'' 144Hz", precio: 3899, categoria: "Monitores", color: [14, 165, 233], etiqueta: "Gaming" }
];

const categorias = [
  ["Laptops", "Potencia para trabajo y estudio"],
  ["Gaming", "Componentes y periféricos premium"],
  ["Redes", "Conectividad sólida y escalable"],
  ["Audio", "Micrófonos, audífonos y bocinas"],
  ["Oficina", "Productividad y ergonomía"]
];

const CART_KEY = "techcore_cart";
let selectedPayment = "card";
let currentSession = null;
let currentSession = null;

// Demo session helpers (fallback cuando la BD no está disponible)
const DEMO_SESSION_KEY = "techcore_demo_session";

const DEMO_USERS = {
  dueno: {
    usuario: "dueno",
    email: "dueno@techcore.com",
    password: "Admin123!",
    nombre: "Dueño TechCore",
    rol: "admin",
    id_usuario: 1
  },
  vendedor1: {
    usuario: "vendedor1",
    email: "vendedor@techcore.com",
    password: "Ventas123!",
    nombre: "Vendedor Demo",
    rol: "vendedor",
    id_usuario: 2
  },
  cliente1: {
    usuario: "cliente1",
    email: "cliente@correo.com",
    password: "Cliente123!",
    nombre: "Cliente Demo",
    rol: "cliente",
    id_usuario: 3
  }
};

const MINI_MODAL_CONTENT = {
  terms: {
    title: "Terminos y condiciones",
    image: "assets/images/info-terms.svg",
    text: "Consulta las reglas de uso, compras y devoluciones para operar con claridad."
  },
  privacy: {
    title: "Aviso de privacidad",
    image: "assets/images/info-privacy.svg",
    text: "Tus datos se usan solo para procesar pedidos y mejorar tu experiencia."
  },
  support: {
    title: "Soporte y ayuda",
    image: "assets/images/info-support.svg",
    text: "Contacta a nuestro equipo para dudas sobre pedidos, pagos o garantias."
  },
  coverage: {
    title: "Cobertura",
    image: "assets/images/info-coverage.svg",
    text: "Revisa zonas de entrega, tiempos estimados y opciones de envio."
  }
};

async function loadSession() {
  try {
    const data = await apiRequest("home", null, "GET");
    currentSession = data?.session || null;
  } catch (error) {
    currentSession = null;
  }
  return currentSession;
}

function updateSessionUI(session) {
  document.querySelectorAll("[data-auth-guest]").forEach((node) => {
    node.style.display = session ? "none" : "";
  });
  document.querySelectorAll("[data-auth-user]").forEach((node) => {
    node.style.display = session ? "" : "none";
  });

  const name = session?.nombre || session?.email || "Usuario";
  const role = session?.rol || "cliente";

  document.querySelectorAll("[data-user-name]").forEach((node) => {
    node.textContent = name;
  });
  document.querySelectorAll("[data-user-role]").forEach((node) => {
    node.textContent = role;
  });

  document.querySelectorAll("[data-user-link]").forEach((node) => {
    if (!session) return;
    node.setAttribute("href", ["admin", "dueno"].includes(role) ? `${pageBase}vistas/dueno.html` : `${pageBase}vistas/cliente.html`);
  });
}

function openMiniModal(key, overrides = null) {
  const content = overrides || MINI_MODAL_CONTENT[key];
  if (!content) return;

  let backdrop = document.querySelector("[data-mini-modal]");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.className = "mini-modal-backdrop";
    backdrop.setAttribute("data-mini-modal", "true");
    backdrop.innerHTML = `
      <div class="mini-modal" role="dialog" aria-modal="true">
        <button type="button" class="modal-close" data-modal-close aria-label="Cerrar">×</button>
        <img class="modal-visual" alt="" />
        <div class="modal-body">
          <h3></h3>
          <p></p>
        </div>
        <div class="modal-actions"></div>
      </div>
    `;
    document.body.appendChild(backdrop);
  }

  const image = backdrop.querySelector(".modal-visual");
  const title = backdrop.querySelector("h3");
  const text = backdrop.querySelector("p");
  const actions = backdrop.querySelector(".modal-actions");

  if (image) image.src = `${pageBase}${content.image}`;
  if (title) title.textContent = content.title;
  if (text) text.textContent = content.text;
  if (actions) {
    actions.innerHTML = (content.actions || [])
      .map((action) => `<a class="btn ${action.variant || "btn-dark"}" href="${action.href}">${action.label}</a>`)
      .join("");
  }

  backdrop.classList.add("is-open");
}

function closeMiniModal() {
  const backdrop = document.querySelector("[data-mini-modal]");
  if (backdrop) backdrop.classList.remove("is-open");
}

function promptLogin(message = "Inicia sesion para continuar.") {
  openMiniModal("login", {
    title: "Inicio de sesion requerido",
    image: "assets/images/info-login.svg",
    text: message,
    actions: [
      { label: "Iniciar sesion", href: `${pageBase}vistas/login.html` },
      { label: "Crear cuenta", href: `${pageBase}vistas/registro.html`, variant: "btn-light" }
    ]
  });
}

function requireSession(message) {
  if (!currentSession) {
    promptLogin(message);
    return false;
  }
  return true;
}

function applyAuthGate(session) {
  const body = document.body;
  const needsAuth = body.classList.contains("page-owner") || body.classList.contains("page-client") || body.classList.contains("page-cart");
  body.classList.toggle("auth-required", needsAuth && !session);

  const gateId = "auth-gate";
  if (needsAuth && !session) {
    if (!document.getElementById(gateId)) {
      const gate = document.createElement("div");
      gate.id = gateId;
      gate.className = "auth-gate";
      gate.innerHTML = `
        <div>
          <strong>Necesitas iniciar sesion</strong>
          <span>Para comprar o administrar datos debes iniciar sesion.</span>
        </div>
        <div class="auth-gate-actions">
          <a class="btn btn-dark" href="${pageBase}vistas/login.html">Iniciar sesion</a>
          <a class="btn btn-light" href="${pageBase}vistas/registro.html">Crear cuenta</a>
        </div>
      `;
      body.prepend(gate);
    }
  } else {
    const existing = document.getElementById(gateId);
    if (existing) existing.remove();
  }

  if (body.classList.contains("page-owner") && session && !["admin", "dueno"].includes(session.rol)) {
    window.location.href = `${pageBase}vistas/cliente.html`;
  }
}

function getDemoSession() {
  try { return JSON.parse(sessionStorage.getItem(DEMO_SESSION_KEY) || "null"); } catch { return null; }
}

function setDemoSession(session) { sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session)); }

function clearDemoSession() { sessionStorage.removeItem(DEMO_SESSION_KEY); }

function demoAuthenticate(payload) {
  const login = String(payload.usuario || payload.email || "").trim().toLowerCase();
  const password = String(payload.password || "");
  const record = Object.values(DEMO_USERS).find((u) => u.usuario === login || u.email === login);
  if (!record || record.password !== password) return null;
  return { ok: true, role: record.rol, session: { id_usuario: record.id_usuario, nombre: record.nombre, usuario: record.usuario, email: record.email, rol: record.rol } };
}

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
  } catch (error) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function cartSubtotal(cart) {
  return cart.reduce((accumulator, item) => accumulator + (item.precio * item.cantidad), 0);
}

function cartShipping(cart) {
  return cart.length > 0 ? (cartSubtotal(cart) >= 5000 ? 0 : 180) : 0;
}

function cartTotal(cart) {
  return cartSubtotal(cart) + cartShipping(cart);
}

function findProduct(id) {
  const fromCatalog = catalogo.find((item) => item.id === id);
  if (fromCatalog) return fromCatalog;

  const nodes = [...document.querySelectorAll(".product-card")];
  const node = nodes.find((item) => item.querySelector(`[data-buy="${id}"]`));
  if (!node) return null;
  const title = node.querySelector("h3")?.textContent?.trim() || "Producto";
  const priceText = node.querySelector(".product-price")?.textContent || "$0";
  return { id, nombre: title, precio: Number(priceText.replace(/[^0-9]/g, "")) || 0 };
}

function money(value) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(value);
}

function svgProduct(name, colorA, colorB) {
  const safeName = String(name).replace(/[<>&"]/g, "");
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" role="img" aria-label="${safeName}">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="rgb(${colorA.join(",")})"/>
          <stop offset="100%" stop-color="rgb(${colorB.join(",")})"/>
        </linearGradient>
      </defs>
      <rect width="360" height="240" rx="28" fill="url(#g)"/>
      <circle cx="286" cy="66" r="42" fill="rgba(255,255,255,0.12)"/>
      <circle cx="92" cy="172" r="58" fill="rgba(255,255,255,0.14)"/>
      <rect x="88" y="58" width="180" height="110" rx="20" fill="rgba(255,255,255,0.84)"/>
      <rect x="106" y="76" width="144" height="74" rx="14" fill="rgba(17,24,39,0.12)"/>
    </svg>
  `)}`;
}

function resolveProductImage(item, fallbackColors = [[22, 93, 255], [17, 24, 39]]) {
  if (item && item.imagen) return item.imagen;
  const categoria = String(item?.categoria || "").toLowerCase();
  const map = {
    "proces": "product-cpu.svg",
    "gpu": "product-gpu.svg",
    "graf": "product-gpu.svg",
    "laptop": "product-laptop.svg",
    "alma": "product-storage.svg",
    "memo": "product-memory.svg",
    "monitor": "product-monitor.svg",
    "audio": "product-audio.svg",
    "red": "product-network.svg"
  };

  const entry = Object.keys(map).find((key) => categoria.includes(key));
  if (entry) {
    return `${pageBase}assets/images/${map[entry]}`;
  }

  return svgProduct(item?.nombre || "Producto", fallbackColors[0], fallbackColors[1]);
}

function renderHome() {
  const strip = document.getElementById("category-strip");
  const grid = document.getElementById("products-grid");

  if (strip) {
    strip.innerHTML = categorias.map(([title, desc], index) => `
      <article class="category-card">
        <div>
          <span class="product-tag">0${index + 1}</span>
          <strong>${title}</strong>
        </div>
        <span>${desc}</span>
      </article>
    `).join("");
  }

  if (grid) {
    grid.innerHTML = catalogo.map((item, index) => `
      <article class="product-card">
          <div class="product-visual">
            <img src="${resolveProductImage(item, [item.color, [17, 24, 39]])}" alt="${item.nombre}">
          </div>
        <span class="product-tag">${item.etiqueta}</span>
        <h3>${item.nombre}</h3>
        <p class="product-meta">${item.categoria}</p>
        <div class="product-price">${money(item.precio)}</div>
        <div class="product-actions">
          <button class="btn btn-accent" type="button" data-buy="${item.id}">Comprar</button>
          <button class="btn btn-light" type="button" data-cart="${item.id}">Carrito</button>
        </div>
      </article>
    `).join("");
  }

  cargarHomeDesdeApi();
}

function renderClientDashboard() {
  const productsGrid = document.getElementById("client-products-grid");
  const cartList = document.getElementById("cart-list");
  const ordersList = document.getElementById("orders-list");

  if (productsGrid) {
    productsGrid.innerHTML = catalogo.map((item) => `
      <article class="product-card">
          <div class="product-visual">
            <img src="${resolveProductImage(item, [item.color, [17, 24, 39]])}" alt="${item.nombre}">
          </div>
        <span class="product-tag">${item.etiqueta}</span>
        <h3>${item.nombre}</h3>
        <p class="product-meta">${item.categoria}</p>
        <div class="product-price">${money(item.precio)}</div>
        <div class="product-actions">
          <button class="btn btn-accent" type="button" data-buy="${item.id}">Agregar</button>
          <button class="btn btn-light" type="button" data-details="${item.id}">Ver</button>
        </div>
      </article>
    `).join("");
  }

  if (cartList) {
    cartList.innerHTML = `
      <article class="cart-item">
        <strong>Carrito vacío</strong>
        <p class="placeholder">Los productos agregados aparecerán aquí para confirmar el pedido.</p>
      </article>
    `;
  }

  if (ordersList) {
    ordersList.innerHTML = ["pendiente", "pagado", "enviado"].map((status, index) => `
      <article class="order-card">
        <div class="order-tag">Pedido #T-00${index + 1}</div>
        <h3>${status.toUpperCase()}</h3>
        <p>Estado normalizado para trazabilidad operativa.</p>
        <span class="status-pill">${status}</span>
      </article>
    `).join("");
  }

  cargarClienteDesdeApi();
  renderCart();
  renderClientAnalytics();
  wireCheckout();
}

function renderOwnerDashboard() {
  const productsTable = document.getElementById("owner-products-table");
  const clientsTable = document.getElementById("owner-clients-table");
  const ordersList = document.getElementById("owner-orders-list");

  if (productsTable) {
    productsTable.innerHTML = catalogo.map((item, index) => `
      <tr>
        <td>SKU-${String(index + 1).padStart(4, "0")}</td>
        <td>${item.nombre}</td>
        <td>${45 - index * 3}</td>
        <td>${money(item.precio)}</td>
        <td><span class="status-pill">activo</span></td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn btn-light btn-small" data-edit-product-json='${escapeAttr(JSON.stringify({
              id_producto: index + 1,
              sku: `SKU-${String(index + 1).padStart(4, "0")}`,
              nombre: item.nombre,
              id_categoria: 1,
              id_marca: 1,
              precio: item.precio,
              stock: 45 - index * 3,
              imagen: "",
              descripcion: ""
            }))}'>Editar</button>
            <button type="button" class="btn btn-danger btn-small" data-delete-product-id="${index + 1}">Eliminar</button>
          </div>
        </td>
      </tr>
    `).join("");
  }

  if (clientsTable) {
    clientsTable.innerHTML = [
      ["dueno", "Sofía Torres", "dueno@techcore.com", "admin"],
      ["ventas01", "Mario León", "ventas@techcore.com", "vendedor"],
      ["cliente01", "Ana Pérez", "ana@correo.com", "cliente"]
    ].map((row) => `
      <tr>
        <td>${row[0]}</td>
        <td>${row[1]}</td>
        <td>${row[2]}</td>
        <td><span class="status-pill">${row[3]}</span></td>
      </tr>
    `).join("");
  }

  if (ordersList) {
    ordersList.innerHTML = [
      [1, "PENDIENTE", "Revisar pago"],
      [2, "PAGADO", "Descontar stock en transacción"],
      [3, "ENVIADO", "Notificación al cliente"]
    ].map((item) => `
      <article class="order-card">
        <div class="order-tag">${item[1]}</div>
        <h3>${item[2]}</h3>
        <p>Diseñado para autorización y seguimiento de cambios de estado.</p>
        <div class="order-admin-actions">
          <select class="order-state-select" data-order-select="1">
            <option value="1">Pendiente</option>
            <option value="2">Pagado</option>
            <option value="3">Enviado</option>
            <option value="4">Entregado</option>
            <option value="5">Cancelado</option>
          </select>
          <button type="button" class="btn btn-light btn-small" data-save-order="1">Actualizar</button>
        </div>
      </article>
    `).join("");
  }

  cargarOwnerDesdeApi();
  renderOwnerAnalytics();
  wireOwnerMetrics();
  // Si la API no responde, los fallbacks internos renderizarán datos demo
}

async function apiRequest(accion, payload = null, method = "GET") {
  const url = new URL(API_PATH, window.location.href);
  if (method === "GET") {
    url.searchParams.set("accion", accion);
    const response = await fetch(url.toString());
    return response.json();
  }

  const response = await fetch(url.toString(), {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accion, ...(payload || {}) })
  });
  return response.json();
}

async function loadSession() {
  try {
    const data = await apiRequest("home", null, "GET");
    currentSession = data.session || null;
  } catch (error) {
    currentSession = null;
  }
  return currentSession;
}

function setAuthRedirect(message) {
  if (message) {
    sessionStorage.setItem("tc_auth_message", message);
  }
  sessionStorage.setItem("tc_auth_redirect", window.location.href);
  window.location.href = `${pageBase}vistas/login.html`;
}

function requireAuth(message = "Inicia sesión para continuar.") {
  if (!currentSession) {
    setAuthRedirect(message);
    return false;
  }
  return true;
}

function requireRole(roles, message) {
  if (!requireAuth(message)) return false;
  if (!roles.includes(currentSession.rol)) {
    alert("No autorizado para esta sección.");
    window.location.href = `${pageBase}vistas/cliente.html`;
    return false;
  }
  return true;
}

function updateSessionUI(session) {
  document.querySelectorAll("[data-auth-guest]").forEach((el) => {
    el.style.display = session ? "none" : "";
  });
  document.querySelectorAll("[data-auth-user]").forEach((el) => {
    el.style.display = session ? "" : "none";
  });

  document.querySelectorAll("[data-user-name]").forEach((el) => {
    el.textContent = session?.nombre || session?.email || "Usuario";
  });
  document.querySelectorAll("[data-user-email]").forEach((el) => {
    el.textContent = session?.email || "";
  });
  document.querySelectorAll("[data-user-role]").forEach((el) => {
    el.textContent = session?.rol || "";
  });
  document.querySelectorAll("[data-user-link]").forEach((el) => {
    if (!session) return;
    el.setAttribute("href", session.rol === "admin" || session.rol === "dueno" ? `${pageBase}vistas/dueno.html` : `${pageBase}vistas/cliente.html`);
  });
}

async function cargarHomeDesdeApi() {
  const grid = document.getElementById("products-grid");
  const strip = document.getElementById("category-strip");
  if (!grid && !strip) return;

  try {
    const data = await apiRequest("home", null, "GET");
    if (strip && Array.isArray(data.categorias)) {
      strip.innerHTML = data.categorias.map((categoria, index) => `
        <article class="category-card">
          <div>
            <span class="product-tag">0${index + 1}</span>
            <strong>${categoria.nombre}</strong>
          </div>
          <span>${categoria.descripcion || "Categoría activa"}</span>
        </article>
      `).join("");
    }

    if (grid && Array.isArray(data.productos)) {
      grid.innerHTML = data.productos.map((item) => `
        <article class="product-card">
          <div class="product-visual">
            <img src="${resolveProductImage(item)}" alt="${item.nombre}">
          </div>
          <span class="product-tag">${item.destacado ? "Destacado" : "Stock"}</span>
          <h3>${item.nombre}</h3>
          <p class="product-meta">${item.categoria} · ${item.marca}</p>
          <div class="product-price">${money(item.precio)}</div>
          <div class="product-actions">
            <button class="btn btn-accent" type="button" data-buy="${item.id_producto}">Comprar</button>
            <button class="btn btn-light" type="button" data-cart="${item.id_producto}">Carrito</button>
          </div>
        </article>
      `).join("");
    }
  } catch (error) {
    // fallback visual local ya renderizado arriba
  }
}

async function cargarClienteDesdeApi() {
  const productsGrid = document.getElementById("client-products-grid");
  const ordersList = document.getElementById("orders-list");
  if (!productsGrid && !ordersList) return;

  try {
    const catalogoData = await apiRequest("catalogo", null, "GET");
    if (productsGrid && Array.isArray(catalogoData.productos)) {
      productsGrid.innerHTML = catalogoData.productos.map((item) => `
        <article class="product-card">
          <div class="product-visual">
            <img src="${resolveProductImage(item)}" alt="${item.nombre}">
          </div>
          <span class="product-tag">${item.destacado ? "Oferta" : "Disponible"}</span>
          <h3>${item.nombre}</h3>
          <p class="product-meta">${item.categoria} · ${item.marca}</p>
          <div class="product-price">${money(item.precio)}</div>
          <div class="product-actions">
            <button class="btn btn-accent" type="button" data-buy="${item.id_producto}">Agregar</button>
            <button class="btn btn-light" type="button" data-details="${item.id_producto}">Ver</button>
          </div>
        </article>
      `).join("");
    }

    const pedidosData = await apiRequest("mis_pedidos", null, "GET");
    if (ordersList && Array.isArray(pedidosData.pedidos) && pedidosData.pedidos.length > 0) {
      ordersList.innerHTML = pedidosData.pedidos.map((pedido) => `
        <article class="order-card">
          <div class="order-tag">Pedido #${pedido.id_pedido}</div>
          <h3>${pedido.estado_nombre}</h3>
          <p>Creado el ${pedido.creado_en}</p>
          <span class="status-pill">${pedido.estado}</span>
        </article>
      `).join("");
    }
  } catch (error) {
    renderClientFallbackDashboard();
  }
}

async function cargarOwnerDesdeApi() {
  const productsTable = document.getElementById("owner-products-table");
  const clientsTable = document.getElementById("owner-clients-table");
  const ordersList = document.getElementById("owner-orders-list");
  if (!productsTable && !clientsTable && !ordersList) return;

  try {
    const data = await apiRequest("dashboard_admin", null, "GET");
    if (productsTable && Array.isArray(data.productos)) {
      productsTable.innerHTML = data.productos.map((item) => `
        <tr>
          <td>${item.sku}</td>
          <td>${item.nombre}</td>
          <td>${item.stock}</td>
          <td>${money(item.precio)}</td>
          <td><span class="status-pill">${item.activo ? "activo" : "inactivo"}</span></td>
          <td>
            <div class="table-actions">
              <button type="button" class="btn btn-light btn-small" data-edit-product-json='${escapeAttr(JSON.stringify(item))}'>Editar</button>
              <button type="button" class="btn btn-danger btn-small" data-delete-product-id="${item.id_producto}">Eliminar</button>
            </div>
          </td>
        </tr>
      `).join("");
    }

    if (clientsTable && Array.isArray(data.clientes)) {
      clientsTable.innerHTML = data.clientes.map((cliente) => `
        <tr>
          <td>${cliente.usuario}</td>
          <td>${cliente.nombre}</td>
          <td>${cliente.email}</td>
          <td><span class="status-pill">${cliente.rol}</span></td>
        </tr>
      `).join("");
    }

    if (ordersList && data.stats) {
      const pedidos = Array.isArray(data.pedidos) ? data.pedidos : [];
      ordersList.innerHTML = pedidos.length > 0 ? pedidos.map((pedido) => `
        <article class="order-card">
          <div class="order-tag">#${pedido.id_pedido} · ${pedido.estado_nombre}</div>
          <h3>${pedido.cliente}</h3>
          <p>${pedido.metodo_pago} · ${pedido.items} artículos · ${money(Number(pedido.total || 0))}</p>
          <div class="order-admin-actions">
            <select class="order-state-select" data-order-select="${pedido.id_pedido}">
              <option value="1" ${pedido.estado === "pendiente" ? "selected" : ""}>Pendiente</option>
              <option value="2" ${pedido.estado === "pagado" ? "selected" : ""}>Pagado</option>
              <option value="3" ${pedido.estado === "enviado" ? "selected" : ""}>Enviado</option>
              <option value="4" ${pedido.estado === "entregado" ? "selected" : ""}>Entregado</option>
              <option value="5" ${pedido.estado === "cancelado" ? "selected" : ""}>Cancelado</option>
            </select>
            <button type="button" class="btn btn-light btn-small" data-save-order="${pedido.id_pedido}">Actualizar</button>
          </div>
        </article>
      `).join("") : `
        <article class="order-card">
          <div class="order-tag">Resumen</div>
          <h3>${data.stats.pedidos} pedidos</h3>
          <p>${data.stats.usuarios} usuarios · ${data.stats.productos} productos · ${data.stats.stock_total} unidades</p>
          <span class="status-pill">Ventas ${money(Number(data.stats.vendidos || 0))}</span>
        </article>
      `;
    }
  } catch (error) {
    renderOwnerFallbackDashboard();
  }
}

function bindActions() {
  function setAuthMessage(form, message, type = "info") {
    const host = form.querySelector("[data-auth-message]");
    if (!host) {
      alert(message);
      return;
    }
    host.textContent = message;
    host.classList.remove("is-error", "is-success");
    if (type === "error") host.classList.add("is-error");
    if (type === "success") host.classList.add("is-success");
  }

  document.addEventListener("click", (event) => {
    const buy = event.target.closest("[data-buy]");
    const cart = event.target.closest("[data-cart]");
    if (buy) {
      event.preventDefault();
      addToCart(Number(buy.dataset.buy));
    }
    if (cart) {
      event.preventDefault();
      addToCart(Number(cart.dataset.cart));
    }
  });

  const homeSearch = document.getElementById("site-search");
  if (homeSearch) {
    homeSearch.form?.addEventListener("submit", (event) => {
      event.preventDefault();
      const query = homeSearch.value.trim().toLowerCase();
      const cards = [...document.querySelectorAll(".product-card")];
      cards.forEach((card) => {
        const text = card.textContent.toLowerCase();
        card.style.display = !query || text.includes(query) ? "" : "none";
      });
    });
  }

  document.querySelectorAll("form[data-auth]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const isRegister = form.dataset.auth === "register";
      const payload = Object.fromEntries(new FormData(form).entries());
      payload.accion = isRegister ? "register_client" : "login";

      setAuthMessage(form, "", "info");

      if (isRegister && payload.password !== payload.password_confirm) {
        setAuthMessage(form, "Las contraseñas no coinciden.", "error");
        return;
      }

      try {
        const response = await fetch(API_PATH, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await response.json();
        if (data.ok) {
          setAuthMessage(form, data.msg || "Operación correcta", "success");
          window.location.href = isRegister ? "login.html" : (["admin", "dueno"].includes(data.role) ? "dueno.html" : "cliente.html");
        } else {
          setAuthMessage(form, data.msg || "No se pudo completar la operación", "error");
        }
      } catch (error) {
        setAuthMessage(form, "No se pudo conectar con el servidor.", "error");
      }
    });
  });

  document.querySelectorAll(".profile-form").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      alert("Perfil listo para integrar con API y sesión de servidor.");
    });
  });

  const productForm = document.getElementById("product-form");
  const productReset = document.getElementById("product-reset");
  if (productForm) {
    productForm.addEventListener("submit", submitOwnerProductForm);
  }
  if (productReset) {
    productReset.addEventListener("click", resetOwnerProductForm);
  }

  document.addEventListener("click", (event) => {
    const paymentMethod = event.target.closest(".payment-method");
    if (!paymentMethod) return;
    selectedPayment = paymentMethod.dataset.payment || "card";
    document.querySelectorAll(".payment-method").forEach((button) => button.classList.remove("active"));
    paymentMethod.classList.add("active");
  });

  document.addEventListener("click", (event) => {
    const edit = event.target.closest("[data-edit-product-json]");
    const remove = event.target.closest("[data-delete-product-id]");
    const saveOrder = event.target.closest("[data-save-order]");

    if (edit) {
      loadOwnerProductToForm(JSON.parse(decodeAttr(edit.dataset.editProductJson)));
    }

    if (remove) {
      removeOwnerProduct(Number(remove.dataset.deleteProductId));
    }

    if (saveOrder) {
      updateOwnerOrderState(Number(saveOrder.dataset.saveOrder));
    }
  });
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/'/g, "&#39;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function decodeAttr(value) {
  const textarea = document.createElement("textarea");
  textarea.innerHTML = value;
  return textarea.value;
}

function resetOwnerProductForm() {
  ["product-id", "product-sku", "product-name", "product-category", "product-brand", "product-price", "product-stock", "product-image", "product-description"].forEach((field) => {
    const node = document.getElementById(field);
    if (node) node.value = "";
  });
}

function loadOwnerProductToForm(product) {
  const map = {
    "product-id": product.id_producto || product.id || "",
    "product-sku": product.sku || product.codigo_sku || "",
    "product-name": product.nombre || "",
    "product-category": product.id_categoria || "",
    "product-brand": product.id_marca || "",
    "product-price": product.precio || "",
    "product-stock": product.stock || "",
    "product-image": product.imagen || product.imagen_url || "",
    "product-description": product.descripcion || ""
  };

  Object.entries(map).forEach(([id, value]) => {
    const node = document.getElementById(id);
    if (node) node.value = value;
  });
}

async function submitOwnerProductForm(event) {
  event.preventDefault();
  const payload = {
    accion: "crud_producto",
    modo: document.getElementById("product-id").value ? "update" : "create",
    id_producto: Number(document.getElementById("product-id").value || 0),
    sku: document.getElementById("product-sku").value.trim(),
    nombre: document.getElementById("product-name").value.trim(),
    id_categoria: Number(document.getElementById("product-category").value || 0),
    id_marca: Number(document.getElementById("product-brand").value || 0),
    precio: Number(document.getElementById("product-price").value || 0),
    stock: Number(document.getElementById("product-stock").value || 0),
    imagen: document.getElementById("product-image").value.trim(),
    descripcion: document.getElementById("product-description").value.trim(),
    activo: 1
  };

  const response = await apiRequest("crud_producto", payload, "POST");
  if (response.ok) {
    alert(response.msg || "Producto guardado");
    resetOwnerProductForm();
    await cargarOwnerDesdeApi();
  } else {
    alert(response.msg || "No se pudo guardar el producto");
  }
}

async function removeOwnerProduct(idProducto) {
  if (!confirm("¿Eliminar este producto?")) return;
  const response = await apiRequest("crud_producto", { modo: "delete", id_producto: idProducto }, "POST");
  if (response.ok) {
    alert(response.msg || "Producto eliminado");
    await cargarOwnerDesdeApi();
  } else {
    alert(response.msg || "No se pudo eliminar el producto");
  }
}

async function updateOwnerOrderState(idPedido) {
  const select = document.querySelector(`[data-order-select="${idPedido}"]`);
  const estado = select ? Number(select.value) : 0;
  if (!estado) return;
  const response = await apiRequest("cambiar_estado_pedido", { id_pedido: idPedido, id_estado_pedido: estado }, "POST");
  if (response.ok) {
    alert(response.msg || "Pedido actualizado");
    await cargarOwnerDesdeApi();
  } else {
    alert(response.msg || "No se pudo actualizar el pedido");
  }
}

function addToCart(productId) {
  const product = findProduct(productId);
  if (!product) {
    alert("No se pudo identificar el producto.");
    return;
  }

  const cart = getCart();
  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.cantidad += 1;
  } else {
    cart.push({ id: productId, nombre: product.nombre, precio: Number(product.precio) || 0, cantidad: 1 });
  }

  saveCart(cart);
  renderCart();
  renderClientAnalytics();
}

function removeFromCart(productId) {
  const cart = getCart().filter((item) => item.id !== productId);
  saveCart(cart);
  renderCart();
  renderClientAnalytics();
}

function updateCartQuantity(productId, delta) {
  const cart = getCart();
  const item = cart.find((entry) => entry.id === productId);
  if (!item) return;
  item.cantidad += delta;
  if (item.cantidad <= 0) {
    removeFromCart(productId);
    return;
  }
  saveCart(cart);
  renderCart();
  renderClientAnalytics();
}

function renderCart() {
  const cart = getCart();
  const cartList = document.getElementById("cart-list");
  const subtotalNode = document.getElementById("cart-subtotal");
  const shippingNode = document.getElementById("cart-shipping");
  const totalNode = document.getElementById("cart-total");
  const checkoutBtn = document.getElementById("checkout-btn");

  if (cartList) {
    if (!cart.length) {
      cartList.innerHTML = `
        <article class="cart-item">
          <strong>Carrito vacío</strong>
          <p class="placeholder">Agrega productos desde el catálogo para armar tu compra.</p>
        </article>
      `;
    } else {
      cartList.innerHTML = cart.map((item) => `
        <article class="cart-item">
          <div class="tech-chip">${item.cantidad} unid.</div>
          <h3>${item.nombre}</h3>
          <p>${money(item.precio)} c/u</p>
          <strong>${money(item.precio * item.cantidad)}</strong>
          <div class="product-actions">
            <button class="btn btn-light" type="button" data-dec="${item.id}">-</button>
            <button class="btn btn-light" type="button" data-inc="${item.id}">+</button>
            <button class="btn btn-danger" type="button" data-del="${item.id}">Eliminar</button>
          </div>
        </article>
      `).join("");
    }
  }

  const subtotal = cartSubtotal(cart);
  const shipping = cartShipping(cart);
  const total = cartTotal(cart);

  if (subtotalNode) subtotalNode.textContent = money(subtotal);
  if (shippingNode) shippingNode.textContent = money(shipping);
  if (totalNode) totalNode.textContent = money(total);
  if (checkoutBtn) checkoutBtn.disabled = cart.length === 0;
}

function renderClientAnalytics() {
  const host = document.getElementById("client-analytics");
  if (!host) return;
  const cart = getCart();
  const subtotal = cartSubtotal(cart);
  const totalItems = cart.reduce((accumulator, item) => accumulator + item.cantidad, 0);
  const average = cart.length ? subtotal / cart.length : 0;
  const topItem = cart.sort((a, b) => b.cantidad - a.cantidad)[0];

  host.innerHTML = [
    ["Productos en carrito", totalItems, `${Math.min(totalItems * 22, 100)}%`],
    ["Subtotal estimado", money(subtotal), `${Math.min((subtotal / 25000) * 100, 100).toFixed(0)}%`],
    ["Ticket medio", money(average || 0), `${Math.min((average / 6000) * 100, 100).toFixed(0)}%`],
    ["Más repetido", topItem ? topItem.nombre : "Sin datos", `${Math.min(totalItems * 15, 100)}%`]
  ].map(([title, value, bar]) => `
    <article class="analytics-card">
      <strong>${value}</strong>
      <span>${title}</span>
      <div class="mini-bar" style="width:${bar}"></div>
    </article>
  `).join("");
}

function renderOwnerAnalytics() {
  const host = document.getElementById("owner-analytics");
  if (!host) return;

  host.innerHTML = [
    ["Conversión", "78%", 78],
    ["Tickets pagados", "$2.9k", 66],
    ["Rotación de inventario", "Alta", 84],
    ["Satisfacción", "4.8/5", 92]
  ].map(([label, value, width]) => `
    <article class="analytics-card">
      <strong>${value}</strong>
      <span>${label}</span>
      <div class="mini-bar" style="width:${width}%"></div>
    </article>
  `).join("");
}

function wireCheckout() {
  const checkoutBtn = document.getElementById("checkout-btn");
  if (!checkoutBtn) return;

  checkoutBtn.addEventListener("click", async () => {
    const cart = getCart();
    if (!cart.length) {
      alert("Tu carrito está vacío.");
      return;
    }

    try {
      const response = await apiRequest("crear_pedido", {
        items: cart.map((item) => ({ id_producto: item.id, cantidad: item.cantidad })),
        payment: selectedPayment
      }, "POST");

      if (response.ok) {
        saveCart([]);
        renderCart();
        renderClientAnalytics();
        alert(`Pedido creado con éxito. Método: ${selectedPayment}.`);
      } else {
        alert(response.msg || "No se pudo crear el pedido.");
      }
    } catch (error) {
      alert("No se pudo procesar la compra.");
    }
  });

  document.addEventListener("click", (event) => {
    const inc = event.target.closest("[data-inc]");
    const dec = event.target.closest("[data-dec]");
    const del = event.target.closest("[data-del]");
    if (inc) updateCartQuantity(Number(inc.dataset.inc), 1);
    if (dec) updateCartQuantity(Number(dec.dataset.dec), -1);
    if (del) removeFromCart(Number(del.dataset.del));
  });
}

function wireOwnerMetrics(stats = null) {
  const salesTotal = document.getElementById("sales-total");
  const salesOrders = document.getElementById("sales-orders");
  const salesStock = document.getElementById("sales-stock");
  const salesAvg = document.getElementById("sales-avg");
  if (!stats) {
    if (salesTotal) salesTotal.textContent = money(128000);
    if (salesOrders) salesOrders.textContent = "42";
    if (salesStock) salesStock.textContent = "08";
    if (salesAvg) salesAvg.textContent = money(2900);
    return;
  }

  if (salesTotal) salesTotal.textContent = money(stats.vendidos || 0);
  if (salesOrders) salesOrders.textContent = String(stats.pedidos || 0);
  if (salesStock) salesStock.textContent = String(stats.stock_total || 0).padStart(2, "0");
  if (salesAvg) salesAvg.textContent = money((stats.vendidos || 0) / Math.max(stats.pedidos || 1, 1));
}

// Small helper to render client fallback orders and analytics
function renderClientFallbackDashboard() {
  const ordersList = document.getElementById("orders-list");
  if (ordersList) {
    const demo = [
      { id_pedido: 1201, estado: "pagado", estado_nombre: "Pagado", creado_en: "2026-05-24 10:40:00" },
      { id_pedido: 1202, estado: "enviado", estado_nombre: "Enviado", creado_en: "2026-05-23 16:20:00" },
      { id_pedido: 1203, estado: "pendiente", estado_nombre: "Pendiente", creado_en: "2026-05-22 09:05:00" }
    ];

    ordersList.innerHTML = demo.map((pedido) => `
      <article class="order-card">
        <div class="order-tag">Pedido #${pedido.id_pedido}</div>
        <h3>${pedido.estado_nombre}</h3>
        <p>Creado el ${pedido.creado_en}</p>
        <span class="status-pill">${pedido.estado}</span>
      </article>
    `).join("");
  }
}

function renderOwnerFallbackDashboard() {
  const productsTable = document.getElementById("owner-products-table");
  const clientsTable = document.getElementById("owner-clients-table");
  const ordersList = document.getElementById("owner-orders-list");

  if (productsTable) {
    productsTable.innerHTML = catalogo.map((item, index) => `
      <tr>
        <td>SKU-${String(index + 1).padStart(4, "0")}</td>
        <td>${item.nombre}</td>
        <td>${45 - index * 3}</td>
        <td>${money(item.precio)}</td>
        <td><span class="status-pill">activo</span></td>
      </tr>
    `).join("");
  }

  if (clientsTable) {
    clientsTable.innerHTML = [
      ["dueno", "Dueño TechCore", "dueno@techcore.com", "admin"],
      ["vendedor1", "Vendedor Demo", "vendedor@techcore.com", "vendedor"],
      ["cliente1", "Cliente Demo", "cliente@correo.com", "cliente"]
    ].map((row) => `
      <tr>
        <td>${row[0]}</td>
        <td>${row[1]}</td>
        <td>${row[2]}</td>
        <td><span class="status-pill">${row[3]}</span></td>
      </tr>
    `).join("");
  }

  if (ordersList) {
    ordersList.innerHTML = [
      ["PENDIENTE", "Cobranza por confirmar"],
      ["PAGADO", "Stock descontado"],
      ["ENVIADO", "Ruta y entrega"],
      ["CANCELADO", "Revisión de incidencias"]
    ].map((item) => `
      <article class="order-card">
        <div class="order-tag">${item[0]}</div>
        <h3>${item[1]}</h3>
        <p>Seguimiento operativo listo para controlar la venta.</p>
      </article>
    `).join("");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  guardRoute();
  renderHome();
  renderClientDashboard();
  renderOwnerDashboard();
  bindActions();
});

async function guardRoute() {
  const isClientPage = document.body.classList.contains("page-client");
  const isOwnerPage = document.body.classList.contains("page-owner");
  if (!isClientPage && !isOwnerPage) {
    return;
  }

  try {
    const response = await fetch(API_PATH);
    const data = await response.json();
    const session = data.session;

    if (!session) {
      window.location.href = `${pageBase}vistas/login.html`;
      return;
    }

    if (isOwnerPage && !["admin", "dueno"].includes(session.rol)) {
      window.location.href = `${pageBase}vistas/cliente.html`;
      return;
    }

    if (isClientPage && ["admin", "dueno"].includes(session.rol)) {
      window.location.href = `${pageBase}vistas/dueno.html`;
    }
  } catch (error) {
    window.location.href = `${pageBase}vistas/login.html`;
  }
}
