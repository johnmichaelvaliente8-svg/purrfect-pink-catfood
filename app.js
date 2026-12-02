// =========================================================================
// CONFIGURATION: Paste your deployed Google Apps Script Web App URL below
// =========================================================================
const GAS_WEB_APP_URL = "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE";

// Default 10 Cat Food Products (Prices in Philippine Pesos ₱)
const DEFAULT_PRODUCTS = [
  {
    id: "CF-01",
    name: "Pink Whiskers Salmon & Tuna Kibble (1.5kg)",
    category: "Dry Food",
    price: 385.00,
    stock: 40,
    emoji: "🐟",
    desc: "Omega-3 rich Atlantic salmon and tuna kibble for shiny coats and indoor adult cats."
  },
  {
    id: "CF-02",
    name: "Kitten Velvet Milk & Chicken Mousse (85g x 6)",
    category: "Kitten",
    price: 290.00,
    stock: 35,
    emoji: "🍼",
    desc: "Gentle DHA-enriched creamy chicken mousse formulated for kittens aged 1–12 months."
  },
  {
    id: "CF-03",
    name: "Royal Purr Hairball Control Chicken & Pumpkin (2kg)",
    category: "Dry Food",
    price: 495.00,
    stock: 28,
    emoji: "🎃",
    desc: "High-fiber pumpkin and lean chicken blend that naturally reduces hairballs."
  },
  {
    id: "CF-04",
    name: "Ocean Blossom Sardine & Shrimp Gravy Pouch (12-Pack)",
    category: "Wet Food",
    price: 420.00,
    stock: 50,
    emoji: "🦐",
    desc: "Hydrating chunks of wild sardine and shrimp in savory pink-salmon broth."
  },
  {
    id: "CF-05",
    name: "Urinary Care Cranberry & Turkey Formula (1.5kg)",
    category: "Specialty",
    price: 560.00,
    stock: 22,
    emoji: "🍒",
    desc: "Balanced pH formula with cranberry extract to support feline urinary tract health."
  },
  {
    id: "CF-06",
    name: "Freeze-Dried Pink Salmon Cubes Treats (100g)",
    category: "Treats",
    price: 215.00,
    stock: 60,
    emoji: "🍣",
    desc: "100% single-ingredient pure freeze-dried salmon cubes with zero preservatives."
  },
  {
    id: "CF-07",
    name: "Grain-Free Duck & Sweet Potato Feast (2kg)",
    category: "Specialty",
    price: 640.00,
    stock: 18,
    emoji: "🦆",
    desc: "Hypoallergenic grain-free recipe ideal for cats with sensitive stomachs."
  },
  {
    id: "CF-08",
    name: "Creamy Strawberry-Pink Tuna Lickable Purée (15g x 10)",
    category: "Treats",
    price: 180.00,
    stock: 75,
    emoji: "🍧",
    desc: "Taurine-boosted hand-feeding liquid cat treats infused with natural beet & tuna."
  },
  {
    id: "CF-09",
    name: "Senior Cat Joint & Heart Mackerel Paté (400g x 4)",
    category: "Wet Food",
    price: 390.00,
    stock: 25,
    emoji: "🥫",
    desc: "Soft-texture mackerel paté enriched with glucosamine and taurine for cats 7+ years."
  },
  {
    id: "CF-10",
    name: "Indoor Weight Management Chicken & Green Tea (3kg)",
    category: "Dry Food",
    price: 720.00,
    stock: 30,
    emoji: "🌿",
    desc: "L-carnitine and green tea extract formula for healthy weight and odor control."
  }
];

const DEFAULT_REVIEWS = [
  { name: "Clarissa M.", cat: "Mochi (Persian)", rating: 5, comment: "Mochi is super picky, but she finished the Pink Whiskers Salmon Kibble in minutes! Fast GCash checkout too." },
  { name: "Jerome T.", cat: "Luna & Sol", rating: 5, comment: "The Urinary Care formula helped my male cat tremendously. Best cat food store in Davao!" },
  { name: "Andrea R.", cat: "Peaches (Kitten)", rating: 5, comment: "Love the aesthetic and the AI assistant helped me pick the right kitten mousse." }
];

// State Management
let state = {
  products: JSON.parse(localStorage.getItem("pp_products")) || DEFAULT_PRODUCTS,
  cart: JSON.parse(localStorage.getItem("pp_cart")) || [],
  orders: JSON.parse(localStorage.getItem("pp_orders")) || [],
  reviews: JSON.parse(localStorage.getItem("pp_reviews")) || DEFAULT_REVIEWS
};

function saveLocalState() {
  localStorage.setItem("pp_products", JSON.stringify(state.products));
  localStorage.setItem("pp_cart", JSON.stringify(state.cart));
  localStorage.setItem("pp_orders", JSON.stringify(state.orders));
  localStorage.setItem("pp_reviews", JSON.stringify(state.reviews));
  updateCartBadge();
}

// =========================================================================
// GOOGLE DRIVE JSON BACKEND SYNC (via Google Apps Script)
// =========================================================================
async function syncFromGoogleDrive() {
  if (!GAS_WEB_APP_URL || GAS_WEB_APP_URL.includes("YOUR_GOOGLE_APPS_SCRIPT")) return;
  try {
    const res = await fetch(`${GAS_WEB_APP_URL}?action=getAll`);
    const data = await res.json();
    if (data.products && data.products.length) state.products = data.products;
    if (data.orders) state.orders = data.orders;
    if (data.reviews && data.reviews.length) state.reviews = data.reviews;
    saveLocalState();
    renderProductsPage();
    renderFeaturedHome();
    renderReviews();
  } catch (err) {
    console.warn("Running in local cache mode until GAS URL is connected:", err);
  }
}

async function postToGoogleDrive(payload) {
  if (!GAS_WEB_APP_URL || GAS_WEB_APP_URL.includes("YOUR_GOOGLE_APPS_SCRIPT")) return;
  try {
    await fetch(GAS_WEB_APP_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.error("Google Drive sync error:", err);
  }
}

// =========================================================================
// PRODUCT RENDERING & FILTERING
// =========================================================================
function createProductCard(p) {
  return `
    <article class="card" itemscope itemtype="https://schema.org/Product">
      <div>
        <span class="product-badge">${p.category} • Stock: ${p.stock}</span>
        <div class="product-emoji">${p.emoji}</div>
        <h3 itemprop="name">${p.name}</h3>
        <p itemprop="description" style="color: var(--muted); font-size: 0.92rem; margin-top: 0.4rem;">${p.desc}</p>
      </div>
      <div>
        <div class="price" itemprop="offers" itemscope itemtype="https://schema.org/Offer">
          <meta itemprop="priceCurrency" content="PHP" />
          <span itemprop="price">₱${p.price.toFixed(2)}</span>
        </div>
        <button class="btn" style="width:100%; justify-content:center;" onclick="addToCart('${p.id}')">
          🛒 Add to Cart
        </button>
      </div>
    </article>
  `;
}

function renderFeaturedHome() {
  const container = document.getElementById("featured-products");
  if (!container) return;
  container.innerHTML = state.products.slice(0, 3).map(createProductCard).join("");
}

function renderProductsPage() {
  const container = document.getElementById("all-products");
  if (!container) return;

  const search = (document.getElementById("search-input")?.value || "").toLowerCase();
  const category = document.getElementById("category-filter")?.value || "All";

  const filtered = state.products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search) || p.desc.toLowerCase().includes(search);
    const matchesCat = category === "All" || p.category === category;
    return matchesSearch && matchesCat;
  });

  container.innerHTML = filtered.length
    ? filtered.map(createProductCard).join("")
    : `<p style="grid-column:1/-1; text-align:center;">No cat food matched your filter.</p>`;
}

// =========================================================================
// SHOPPING CART & GCASH QR CHECKOUT (Account: L..D... C. M.......)
// =========================================================================
function addToCart(productId) {
  const product = state.products.find(p => p.id === productId);
  if (!product) return;

  const existing = state.cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
  }
  saveLocalState();
  openCartModal();
}

function changeQty(productId, delta) {
  const item = state.cart.find(i => i.id === productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter(i => i.id !== productId);
  }
  saveLocalState();
  renderCartModal();
}

function updateCartBadge() {
  const count = state.cart.reduce((sum, item) => sum + item.qty, 0);
  document.querySelectorAll(".cart-count").forEach(el => (el.textContent = count));
}

function renderCartModal() {
  const list = document.getElementById("cart-items-list");
  const totalEl = document.getElementById("cart-total-amount");
  if (!list || !totalEl) return;

  if (!state.cart.length) {
    list.innerHTML = `<p style="text-align:center; color:var(--muted); padding:1rem;">Your pink basket is empty 🐾</p>`;
    totalEl.textContent = "₱0.00";
    return;
  }

  let total = 0;
  list.innerHTML = state.cart.map(item => {
    const sub = item.price * item.qty;
    total += sub;
    return `
      <div class="order-item-row">
        <div>
          <strong>${item.name}</strong><br/>
          <small>₱${item.price.toFixed(2)} x ${item.qty}</small>
        </div>
        <div style="display:flex; align-items:center; gap:0.4rem;">
          <button class="btn btn-sm btn-outline" onclick="changeQty('${item.id}', -1)">-</button>
          <span>${item.qty}</span>
          <button class="btn btn-sm btn-outline" onclick="changeQty('${item.id}', 1)">+</button>
        </div>
      </div>
    `;
  }).join("");

  totalEl.textContent = `₱${total.toFixed(2)}`;
}

function openCartModal() {
  renderCartModal();
  document.getElementById("cart-modal")?.classList.add("open");
}

function closeModals() {
  document.querySelectorAll(".modal-backdrop").forEach(m => m.classList.remove("open"));
}

function submitOrder(e) {
  e.preventDefault();
  if (!state.cart.length) {
    alert("Please add at least one cat food item to your cart first.");
    return;
  }

  const customerName = document.getElementById("cust-name").value.trim();
  const customerPhone = document.getElementById("cust-phone").value.trim();
  const customerAddress = document.getElementById("cust-address").value.trim();
  const gcashRef = document.getElementById("gcash-ref").value.trim();
  const total = state.cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  const newOrder = {
    orderId: "ORD-" + Date.now().toString().slice(-6),
    date: new Date().toLocaleString("en-PH"),
    customerName,
    customerPhone,
    customerAddress,
    gcashRef,
    paidTo: "L..D... C. M.......",
    items: [...state.cart],
    total,
    status: "Pending GCash Verification"
  };

  state.orders.unshift(newOrder);
  state.cart = [];
  saveLocalState();
  postToGoogleDrive({ action: "createOrder", order: newOrder });

  alert(`Salamat, ${customerName}! Order ${newOrder.orderId} (₱${total.toFixed(2)}) sent to L..D... C. M....... via GCash Ref #${gcashRef}. Track it anytime in Order Manager.`);
  e.target.reset();
  closeModals();
}

// =========================================================================
// ORDER MANAGEMENT & CUSTOMER SERVICE MODAL
// =========================================================================
function openOrdersModal() {
  renderOrdersList();
  document.getElementById("orders-modal")?.classList.add("open");
}

function renderOrdersList() {
  const container = document.getElementById("orders-list-container");
  if (!container) return;

  if (!state.orders.length) {
    container.innerHTML = `<p style="color:var(--muted); text-align:center;">No orders recorded yet.</p>`;
    return;
  }

  container.innerHTML = state.orders.map((ord, idx) => `
    <div class="card" style="margin-bottom:1rem; padding:1rem;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong>${ord.orderId} — ${ord.customerName}</strong>
        <span class="badge-status">${ord.status}</span>
      </div>
      <small style="color:var(--muted);">${ord.date} | GCash Ref: <b>${ord.gcashRef}</b> (Paid to ${ord.paidTo})</small>
      <p style="font-size:0.9rem; margin:0.5rem 0;">
        ${ord.items.map(i => `${i.qty}x ${i.name}`).join(", ")}
      </p>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.5rem;">
        <strong>Total: ₱${ord.total.toFixed(2)}</strong>
        <select onchange="updateOrderStatus(${idx}, this.value)" style="padding:0.3rem; border-radius:8px; border:1px solid var(--pink-300);">
          <option value="Pending GCash Verification" ${ord.status === "Pending GCash Verification" ? "selected" : ""}>Pending GCash Verification</option>
          <option value="Payment Verified - Packing" ${ord.status === "Payment Verified - Packing" ? "selected" : ""}>Payment Verified - Packing</option>
          <option value="Out for Delivery" ${ord.status === "Out for Delivery" ? "selected" : ""}>Out for Delivery</option>
          <option value="Delivered" ${ord.status === "Delivered" ? "selected" : ""}>Delivered</option>
        </select>
      </div>
    </div>
  `).join("");
}

function updateOrderStatus(index, newStatus) {
  state.orders[index].status = newStatus;
  saveLocalState();
  postToGoogleDrive({ action: "updateOrder", order: state.orders[index] });
  renderOrdersList();
}

// =========================================================================
// TESTIMONIALS & CUSTOMER REVIEWS
// =========================================================================
function renderReviews() {
  const container = document.getElementById("reviews-container");
  if (!container) return;

  container.innerHTML = state.reviews.map(r => `
    <div class="card">
      <div>
        <div class="stars">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</div>
        <p>"${r.comment}"</p>
      </div>
      <div style="margin-top:1rem; font-weight:700; color:var(--pink-700);">
        — ${r.name} <span style="font-weight:400; color:var(--muted);">(${r.cat})</span>
      </div>
    </div>
  `).join("");
}

function submitReview(e) {
  e.preventDefault();
  const name = document.getElementById("rev-name").value.trim();
  const cat = document.getElementById("rev-cat").value.trim();
  const rating = parseInt(document.getElementById("rev-rating").value, 10);
  const comment = document.getElementById("rev-comment").value.trim();

  const newReview = { name, cat, rating, comment };
  state.reviews.unshift(newReview);
  saveLocalState();
  postToGoogleDrive({ action: "addReview", review: newReview });
  renderReviews();
  e.target.reset();
  alert("Thank you for sharing your cat's review! 🐾");
}

// =========================================================================
// CONTACT / CUSTOMER SERVICE FORM
// =========================================================================
function submitContactForm(e) {
  e.preventDefault();
  const payload = {
    action: "contactMessage",
    name: document.getElementById("contact-name").value.trim(),
    email: document.getElementById("contact-email").value.trim(),
    topic: document.getElementById("contact-topic").value,
    message: document.getElementById("contact-message").value.trim(),
    date: new Date().toLocaleString("en-PH")
  };
  postToGoogleDrive(payload);
  alert("Message received! Our customer care team will reply within 2 hours.");
  e.target.reset();
}

// =========================================================================
// EMBEDDED AI VIRTUAL ASSISTANT (PurrBot Cat Nutritionist)
// =========================================================================
function toggleAIChat() {
  document.getElementById("ai-chatbox")?.classList.toggle("open");
}

function sendAIMessage(e) {
  e.preventDefault();
  const input = document.getElementById("ai-user-input");
  const text = input.value.trim();
  if (!text) return;

  appendChatMsg(text, "user");
  input.value = "";

  setTimeout(() => {
    const reply = generateAIResponse(text.toLowerCase());
    appendChatMsg(reply, "bot");
  }, 350);
}

function appendChatMsg(text, sender) {
  const box = document.getElementById("ai-messages");
  if (!box) return;
  const div = document.createElement("div");
  div.className = `msg ${sender}`;
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function generateAIResponse(q) {
  if (q.includes("kitten") || q.includes("baby")) {
    return "For kittens (1–12 mos), I recommend 'Kitten Velvet Milk & Chicken Mousse' at ₱290.00! It has DHA for brain and eye growth.";
  }
  if (q.includes("hairball") || q.includes("vomit") || q.includes("fur")) {
    return "Try 'Royal Purr Hairball Control Chicken & Pumpkin (2kg)' for ₱495.00. Natural pumpkin fiber clears hairballs gently.";
  }
  if (q.includes("urinary") || q.includes("uti") || q.includes("pee")) {
    return "Our 'Urinary Care Cranberry & Turkey Formula (1.5kg)' at ₱560.00 balances urinary pH and supports kidney health.";
  }
  if (q.includes("senior") || q.includes("old")) {
    return "For cats 7+ years, 'Senior Cat Joint & Heart Mackerel Paté' (₱390.00) is soft to chew and packed with glucosamine.";
  }
  if (q.includes("gcash") || q.includes("pay") || q.includes("payment")) {
    return "We accept secure GCash QR payments! Scan our QR code at checkout under account name L..D... C. M....... and enter your Reference Number.";
  }
  if (q.includes("cheap") || q.includes("budget") || q.includes("treat")) {
    return "Our 'Creamy Strawberry-Pink Tuna Lickable Purée (10-pack)' is only ₱180.00, and 'Freeze-Dried Pink Salmon Cubes' are ₱215.00!";
  }
  return "Meow! Tell me your cat's age (kitten, adult, senior) or health need (hairball, urinary, weight, sensitive stomach) and I'll pick the best ₱ cat food!";
}

// =========================================================================
// SHARED MODALS & AI WIDGET INJECTION ACROSS ALL 4 PAGES
// =========================================================================
function injectGlobalUI() {
  const globalHTML = `
    <!-- Shopping Cart & GCash QR Checkout Modal -->
    <div id="cart-modal" class="modal-backdrop">
      <div class="modal">
        <div class="modal-header">
          <h3>🛒 Your Pink Cat Food Cart</h3>
          <button class="close-btn" onclick="closeModals()">&times;</button>
        </div>
        <div id="cart-items-list"></div>
        <div style="display:flex; justify-content:space-between; font-size:1.2rem; margin:1rem 0;">
          <strong>Total Amount:</strong>
          <strong id="cart-total-amount" style="color:var(--pink-600);">₱0.00</strong>
        </div>

        <div class="gcash-box">
          <div style="font-weight:800; font-size:1.1rem;">GCash Express QR Payment</div>
          <div style="font-size:0.9rem; opacity:0.95;">Account Name: <strong>L..D... C. M.......</strong></div>
          <div class="gcash-qr-frame">
            <!-- Dynamic QR Code SVG/API representing GCash Merchant Payload -->
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&color=007dfe&data=GCASH-PAY-L..D...-C.-M......." alt="GCash QR Code for L..D... C. M......." width="160" height="160" />
          </div>
          <div style="font-size:0.8rem;">Scan with GCash App • Verify recipient: <b>L..D... C. M.......</b></div>
        </div>

        <form onsubmit="submitOrder(event)">
          <div class="form-group">
            <label>Full Name</label>
            <input type="text" id="cust-name" required placeholder="Juan Dela Cruz" />
          </div>
          <div class="form-group">
            <label>Mobile Number</label>
            <input type="tel" id="cust-phone" required placeholder="09XX-XXX-XXXX" />
          </div>
          <div class="form-group">
            <label>Delivery Address</label>
            <input type="text" id="cust-address" required placeholder="Street, Barangay, City" />
          </div>
          <div class="form-group">
            <label>GCash Reference Number (13 digits)</label>
            <input type="text" id="gcash-ref" required placeholder="Enter GCash Ref No. after scanning QR" />
          </div>
          <button type="submit" class="btn" style="width:100%; justify-content:center;">✅ Confirm GCash Order</button>
        </form>
      </div>
    </div>

    <!-- Order Management & Customer Service Modal -->
    <div id="orders-modal" class="modal-backdrop">
      <div class="modal">
        <div class="modal-header">
          <h3>📦 Order & Customer Service Manager</h3>
          <button class="close-btn" onclick="closeModals()">&times;</button>
        </div>
        <p style="font-size:0.88rem; color:var(--muted); margin-bottom:1rem;">
          Track customer orders, verify GCash references paid to <b>L..D... C. M.......</b>, and update delivery status (auto-syncs to Google Drive JSON).
        </p>
        <div id="orders-list-container"></div>
      </div>
    </div>

    <!-- Floating AI Virtual Assistant -->
    <button class="ai-widget-btn" onclick="toggleAIChat()">🐱 Ask PurrBot AI</button>
    <div id="ai-chatbox" class="ai-chatbox">
      <div class="ai-header">
        <span>🐾 PurrBot Cat Nutrition AI</span>
        <button onclick="toggleAIChat()" style="background:none; border:none; color:white; font-size:1.2rem; cursor:pointer;">&times;</button>
      </div>
      <div id="ai-messages" class="ai-messages">
        <div class="msg bot">Hi! I'm PurrBot 🎀 Ask me which cat food is best for kittens, hairballs, urinary care, or GCash checkout!</div>
      </div>
      <form class="ai-input-row" onsubmit="sendAIMessage(event)">
        <input type="text" id="ai-user-input" placeholder="Ask about cat food..." />
        <button type="submit" class="btn btn-sm" style="border-radius:0;">Send</button>
      </form>
    </div>
  `;

  document.body.insertAdjacentHTML("beforeend", globalHTML);
}

document.addEventListener("DOMContentLoaded", () => {
  injectGlobalUI();
  updateCartBadge();
  renderFeaturedHome();
  renderProductsPage();
  renderReviews();
  syncFromGoogleDrive();
});
