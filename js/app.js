
const fmt = (n) => n.toLocaleString("fa-IR") + " تومان";
const byId = (id) => PRODUCTS.find(p => p.id === id);
const newsById = (id) => NEWS.find(n => n.id === id);
const catIcon = (key) => CATEGORIES.find(c => c.key === key)?.icon || "bi-box";

/* ---------- وضعیت برنامه ---------- */
let state = {
  filter: "all",
  sort: "default",
  cart: JSON.parse(localStorage.getItem("techbox_cart") || "{}"), // {id: qty}
};
let quickViewId = null; //شناسه محصول
let quickViewQty = 1;  //تعداد محصول انتخابی

const saveCart = () => localStorage.setItem("techbox_cart", JSON.stringify(state.cart));

/* =========================================================
   ۱) اخبار
   ========================================================= */
function renderNews(){
  const wrap = document.getElementById("newsGrid");
  wrap.innerHTML = NEWS.map(n => `
    <div class="col-md-6 col-lg-4">
      <article class="news-card h-100" id="news-${n.id}">
        <div class="news-icon"><i class="bi ${n.icon}"></i></div>
        <div class="news-body">
          <div class="news-meta">
            <span class="badge-cat">${n.category}</span>
            <span class="news-date"><i class="bi bi-clock-history"></i> ${n.date}</span>
          </div>
          <h3>${n.title}</h3>
          <p>${n.excerpt}</p>
          <a href="#" class="read-more" data-news-id="${n.id}">ادامه مطلب <i class="bi bi-arrow-left"></i></a>
        </div>
      </article>
    </div>
  `).join(""); //در آرایه ها متود تبدیل
}

function highlightNews(id){
  document.getElementById("news-section")?.scrollIntoView({ behavior: "smooth", block: "start" });//متود اسککرول به موقیت خاسته شده علامت سوال فقط جلوی خطا ها را میگیذد
  setTimeout(() => {
    const card = document.getElementById(`news-${id}`);
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.add("flash");
    setTimeout(() => card.classList.remove("flash"), 1600);
  }, 350);
}

/* =========================================================
   ۲) فیلترها و محصولات
   ========================================================= */
function renderFilters(){
  const wrap = document.getElementById("categoryFilters");
  const allPill = `<li class="nav-item"><button class="nav-link active" data-filter="all">همه</button></li>`;
  const pills = CATEGORIES.map(c => `
    <li class="nav-item">
      <button class="nav-link" data-filter="${c.key}"><i class="bi ${c.icon}"></i> ${c.key}</button>
    </li>
  `).join("");
  wrap.innerHTML = allPill + pills;
}

function getVisibleProducts(){
  let list = PRODUCTS.filter(p => state.filter === "all" || p.category === state.filter);
  if (state.sort === "price-asc") list = [...list].sort((a,b) => a.price - b.price);
  if (state.sort === "price-desc") list = [...list].sort((a,b) => b.price - a.price);
  if (state.sort === "name") list = [...list].sort((a,b) => a.name.localeCompare(b.name, "fa"));
  return list; //آرایه ای از محصولات 
}

function renderProducts(){
  const grid = document.getElementById("productsGrid"); //کانتینر برای ساخت محصول ها
  const empty = document.getElementById("emptyState"); //پیام یافت نشد محصول
  const count = document.getElementById("resultsCount");
  const list = getVisibleProducts();

  count.textContent = `${list.length.toLocaleString("fa-IR")} از ${PRODUCTS.length.toLocaleString("fa-IR")} محصول`;

  if (list.length === 0){
    grid.innerHTML = "";
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  grid.innerHTML = list.map(p => `
    <div class="col-sm-6 col-lg-4 col-xl-3">
      <div class="product-card h-100" data-id="${p.id}">
        <div class="product-visual" data-bs-toggle="modal" data-bs-target="#quickViewModal" data-id="${p.id}">
          <span class="badge-cat">${p.category}</span>
          <img class ="pro-img-fit" src="${p.icon}" alt="">
        </div>
        <div class="product-body">
          <h3 data-bs-toggle="modal" data-bs-target="#quickViewModal" data-id="${p.id}">${p.name}</h3>
          <p class="product-specs">${p.specs}</p>
          <div class="product-footer">
            <span class="price">${fmt(p.price)}</span>
            <button class="add-btn" data-action="add" data-id="${p.id}" aria-label="افزودن به سبد">
              <i class="bi bi-plus-lg"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  `).join("");
}

/* =========================================================
   ۳) سبد خرید (Bootstrap Offcanvas)
   ========================================================= */
function cartCount(){ return Object.values(state.cart).reduce((a,b) => a+b, 0); } //تعدادکالا ها را بدون در نظر گرفتن نوع آنها به دست میاورد
function cartTotal(){
  return Object.entries(state.cart).reduce((sum, [id, qty]) => {
    const p = byId(Number(id));
    return sum + (p ? p.price * qty : 0);
  }, 0);
}
function addToCart(id, qty = 1){
  state.cart[id] = (state.cart[id] || 0) + qty;//اگر محصول باشد تعداد را با تعداد محصول سبد چمع میبندد
  saveCart(); renderCart();
} //هنگام کلیک رو افزودن به سبد اعمال میشود و دو ورودی میگیرد شناسه ی کالا و تعداد آن
function setQty(id, qty){//تغییر تعدا محصل در سبد
  if (qty <= 0) delete state.cart[id]; else state.cart[id] = qty;
  saveCart(); renderCart();
}
function removeFromCart(id){ delete state.cart[id]; saveCart(); renderCart(); }

function renderCart(){
  const badge = document.getElementById("cartBadge");//تعدادمحصول
  const itemsWrap = document.getElementById("cartItems");
  const emptyMsg = document.getElementById("cartEmptyMsg");
  const checkoutBtn = document.getElementById("checkoutBtn");

  const n = cartCount();
  badge.textContent = n.toLocaleString("fa-IR");
  badge.classList.toggle("d-none", n === 0);//تاگل کردن برای نمایش تعداد

  const entries = Object.entries(state.cart).filter(([id, qty]) => qty > 0 && byId(Number(id))); //ساخت آرایه دی محصول های ورودی به سبد فلتر کردن این که تعداد صفر نباشد و محصول داخل دیتا بیس باشد

  if (entries.length === 0){//سبد خالی
    itemsWrap.innerHTML = "";
    emptyMsg.hidden = false;
    checkoutBtn.disabled = true;
  } else {
    emptyMsg.hidden = true;
    checkoutBtn.disabled = false;
    itemsWrap.innerHTML = entries.map(([id, qty]) => {
      const p = byId(Number(id));
      return `
        <div class="cart-item" data-id="${p.id}">
          <div class="cart-item-icon"><img class="pro-img-fit-cart" src="${p.icon}"></div>
          <div class="cart-item-info">
            <h4>${p.name}</h4>
            <span class="price">${fmt(p.price)}</span>
            <div class="cart-item-actions">
              <div class="qty-control">
                <button data-action="dec" aria-label="کاهش"><i class="bi bi-dash"></i></button>
                <span>${qty.toLocaleString("fa-IR")}</span>
                <button data-action="inc" aria-label="افزایش"><i class="bi bi-plus"></i></button>
              </div>
              <button class="remove-btn" data-action="remove">حذف</button>
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  document.getElementById("cartTotal").textContent = fmt(cartTotal());//نمایش مجموع 
  document.getElementById("checkoutTotal").textContent = fmt(cartTotal());//نمایش مجموع
}

/* =========================================================
   ۴) نمای سریع محصول (Bootstrap Modal)
   ========================================================= */
function fillQuickView(id){
  const p = byId(id);
  if (!p) return;//وچو محصول در دیتا بیس
  quickViewId = id; // هنگام کلیک روی دکه ی سبد ذخیره شناسه برای دسترسی به آن
  quickViewQty = 1;
  document.getElementById("qvIcon").src = p.icon;
  document.getElementById("qvCategory").textContent = p.category;
  document.getElementById("qvName").textContent = p.name;
  document.getElementById("qvSpecs").textContent = p.specs;
  document.getElementById("qvDesc").textContent = p.desc;
  document.getElementById("qvPrice").textContent = fmt(p.price);
  document.getElementById("qvQty").textContent = quickViewQty.toLocaleString("fa-IR");//تعداد محصول در مدال
}

/* =========================================================
   ۵) تسویه‌حساب
   ========================================================= */
function validateCheckout(){//تابع اعتبار سنجی
  let valid = true;
  const name = document.getElementById("custName");
  const phone = document.getElementById("custPhone");
  const address = document.getElementById("custAddress");
  [name, phone, address].forEach(el => el.classList.remove("is-invalid"));// با این حلقه تمام ورودی ها برسی میشود اگر یک وردودی درستباشد اصلاح میشودکلاس بوت استرپ برای قرمز کردن لیبل و کادر هنگتم اشتباه وارد کردن مقدار

  if (!name.value.trim()){
    name.classList.add("is-invalid");
    document.getElementById("custNameFeedback").textContent = "نام را وارد کنید.";
    valid = false;
  }
  if (!/^09\d{9}$/.test(phone.value.trim())){//فرمت ریجکیس
    phone.classList.add("is-invalid");
    document.getElementById("custPhoneFeedback").textContent = "شماره موبایل معتبر نیست (مثال: 09123456789).";
    valid = false;
  }
  if (!address.value.trim() || address.value.trim().length < 6){
    address.classList.add("is-invalid");
    document.getElementById("custAddressFeedback").textContent = "آدرس را کامل‌تر وارد کنید.";
    valid = false;
  }
  return valid;
}

/* ---------- دسته‌بندی‌ها در فوتر ---------- */
function renderFooterCategories(){
  const wrap = document.getElementById("footerCategories");
  if (!wrap) return;//جلوگیری از خطا
  wrap.innerHTML = CATEGORIES.map(c => `
    <li><a href="#products-section" data-cat="${c.key}"><i class="bi ${c.icon}"></i> ${c.key}</a></li>
  `).join("");
  wrap.addEventListener("click", (e) => {
    const link = e.target.closest("[data-cat]");//به سمت بالا حرکت میکند تا دیتا را پیدا کند
    if (!link) return;//اگر روی لینک نبود کلیک
    e.preventDefault();// رفرش شدن صفحه
    state.filter = link.dataset.cat; // تغییر آرایه ی فیلتر ها
    document.querySelectorAll("#categoryFilters .nav-link").forEach(b =>
      b.classList.toggle("active", b.dataset.filter === state.filter)
    );
    renderProducts();
    document.getElementById("products-section").scrollIntoView({ behavior: "smooth" });
  });
}

/* =========================================================
   ۶) سرچ زنده نوبار (اخبار + محصولات)
   ========================================================= */
function buildSearchIndex(){
  const productItems = PRODUCTS.map(p => ({
    type: "product", id: p.id, icon: p.icon,
    title: p.name, sub: `${p.category} · ${fmt(p.price)}`,
    haystack: `${p.name} ${p.category} ${p.specs} ${p.desc}`,
  }));//تایپ برای مشخص کردن محصول بودن این آبجکت
  const newsItems = NEWS.map(n => ({
    type: "news", id: n.id, icon: n.icon,
    title: n.title, sub: `خبر · ${n.category}`,
    haystack: `${n.title} ${n.category} ${n.excerpt}`,
  }));//haystackتبدبل به یک خط برای سرچ همه ی وضوعات
  return [...productItems, ...newsItems];
}
const SEARCH_INDEX = buildSearchIndex();

function renderSearchResults(query){//ورودی کاربر
  const box = document.getElementById("searchResults");
  const q = query.trim();
  if (!q){ box.innerHTML = ""; box.hidden = true; return; }

  const matches = SEARCH_INDEX.filter(item => item.haystack.includes(q)).slice(0, 7);//بیشتر از 7 نمایش نمیدهیم

  if (matches.length === 0){
    box.innerHTML = `<div class="search-empty">نتیجه‌ای برای «${q}» پیدا نشد.</div>`;
    box.hidden = false;
    return;
  }

  box.innerHTML = matches.map(m => `
    <button type="button" class="search-result-item" data-type="${m.type}" data-id="${m.id}">
      <span class="sr-icon"><i class="bi ${m.icon}"></i></span>
      <span class="sr-text">
        <span class="sr-title">${m.title}</span>
        <span class="sr-sub">${m.sub}</span>
      </span>
      <span class="sr-tag">${m.type === "product" ? "محصول" : "خبر"}</span>
    </button>
  `).join("");
  box.hidden = false;
}

function closeSearchResults(){
  const box = document.getElementById("searchResults");
  box.hidden = true;
}

/* =========================================================
   رویدادها
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  renderNews();
  renderFilters();
  renderProducts();
  renderCart();
  renderFooterCategories();

  /* --- سرچ زنده نوبار --- */
  const searchInput = document.getElementById("navSearchInput");
  searchInput.addEventListener("input", (e) => renderSearchResults(e.target.value));
  searchInput.addEventListener("focus", (e) => { if (e.target.value.trim()) renderSearchResults(e.target.value); });

  document.getElementById("searchResults").addEventListener("click", (e) => {
    const btn = e.target.closest(".search-result-item");
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.type === "product"){
      fillQuickView(id);
      bootstrap.Modal.getOrCreateInstance(document.getElementById("quickViewModal")).show();
    } else {
      highlightNews(id);
    }
    closeSearchResults();
    searchInput.blur();
    const navbarCollapse = document.getElementById("mainNavbar");
    if (navbarCollapse.classList.contains("show")){
      bootstrap.Collapse.getOrCreateInstance(navbarCollapse).hide();
    }
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrapper")) closeSearchResults();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSearchResults();
  });

  /* --- فیلتر رسته‌ها --- */
  document.getElementById("categoryFilters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    document.querySelectorAll("#categoryFilters .nav-link").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.filter = btn.dataset.filter;
    renderProducts();
  });

  /* --- مرتب‌سازی --- */
  document.getElementById("sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderProducts();
  });

  /* --- افزودن سریع به سبد از روی کارت --- */
  document.getElementById("productsGrid").addEventListener("click", (e) => {
    const btn = e.target.closest('[data-action="add"]');
    if (!btn) return;
    addToCart(Number(btn.dataset.id), 1);
    const toastEl = document.getElementById("addToast");
    bootstrap.Toast.getOrCreateInstance(toastEl).show();//نوتیف افزودن
  });

  /* --- خبر: کلیک روی «ادامه مطلب» (نمایشی) --- */
  document.getElementById("newsGrid").addEventListener("click", (e) => {
    const link = e.target.closest(".read-more");
    if (!link) return;
    e.preventDefault();
  });

  /* --- مودال نمای سریع: پرکردن محتوا هنگام باز شدن --- */
  document.getElementById("quickViewModal").addEventListener("show.bs.modal", (e) => {
    const trigger = e.relatedTarget;
    if (trigger?.dataset?.id) fillQuickView(Number(trigger.dataset.id));
  });
  document.getElementById("qvMinus").addEventListener("click", () => {
    quickViewQty = Math.max(1, quickViewQty - 1);
    document.getElementById("qvQty").textContent = quickViewQty.toLocaleString("fa-IR");
  });
  document.getElementById("qvPlus").addEventListener("click", () => {
    quickViewQty += 1;
    document.getElementById("qvQty").textContent = quickViewQty.toLocaleString("fa-IR");
  });
  document.getElementById("qvAddToCart").addEventListener("click", () => {
    if (quickViewId != null){
      addToCart(quickViewId, quickViewQty);
      bootstrap.Modal.getInstance(document.getElementById("quickViewModal"))?.hide();
    }
  });//ایونت بوت استرپی

  /* --- سبد خرید: تغییر تعداد / حذف --- */
  document.getElementById("cartItems").addEventListener("click", (e) => {
    const row = e.target.closest(".cart-item");//برای دریافت شناسه ی محصول
    if (!row) return;
    const id = Number(row.dataset.id);
    const action = e.target.closest("[data-action]")?.dataset.action;
    const currentQty = state.cart[id] || 0;//دریافت تعداد محصول
    if (action === "inc") setQty(id, currentQty + 1);
    if (action === "dec") setQty(id, currentQty - 1);
    if (action === "remove") removeFromCart(id);
  });

  /* --- تسویه‌حساب --- */
  document.getElementById("checkoutBtn").addEventListener("click", () => {
    document.getElementById("checkoutTotal").textContent = fmt(cartTotal());//نمایش قیمت
    document.getElementById("checkoutFormWrap").hidden = false;
    document.getElementById("checkoutSuccess").hidden = true;
    bootstrap.Offcanvas.getInstance(document.getElementById("cartOffcanvas"))?.hide();//بسته شدن سبد خرید
    bootstrap.Modal.getOrCreateInstance(document.getElementById("checkoutModal")).show();
  });
  document.getElementById("checkoutForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateCheckout()) return;
    document.getElementById("checkoutFormWrap").hidden = true;
    document.getElementById("checkoutSuccess").hidden = false;
    state.cart = {};
    saveCart();
    renderCart();
  });
  document.getElementById("successCloseBtn").addEventListener("click", () => {
    bootstrap.Modal.getInstance(document.getElementById("checkoutModal"))?.hide();
    document.getElementById("checkoutForm").reset();//پاک کردن فرم
  });

  /* --- خبرنامه (نمایشی) --- */
  document.getElementById("newsletterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("newsletterEmail");
    input.value = "";
    input.placeholder = "با تشکر! ثبت شد ✓";
  });
});
