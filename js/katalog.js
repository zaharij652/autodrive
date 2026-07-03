/*
  AutoDrive — Каталог Авто (Оновлений під точні моделі)
*/

const UNSPLASH_ACCESS_KEY = "VvShFCnczf2TvdPhVfZzyLbEGHa-C7OBkj_KCkfno4U";
const UNSPLASH_API = "https://api.unsplash.com/search/photos";
const VPIC_API = "https://vpic.nhtsa.dot.gov/api/vehicles";

const POPULAR_MAKES = [
  "Toyota", "BMW", "Mercedes-Benz", "Audi", "Volkswagen",
  "Ford", "Honda", "Hyundai", "Kia", "Mazda", "Nissan", "Chevrolet",
];

const FUEL_TYPES = ["Бензин", "Дизель", "Гібрид", "Електро"];
const TRANSMISSIONS = ["Автоматична", "Механічна", "Робот", "Варіатор"];

const state = {
  make: POPULAR_MAKES[0],
  fuelFilter: "Усі",
  sortOrder: "default",
  listings: [],
  status: "idle", 
  errorMessage: "",
};

// ТЕПЕР КЕШУЄМО ЗА КЛЮЧЕМ "MAKE-MODEL"
const imageCache = new Map(); 
let activeAbortController = null;

const carsCount =
document.getElementById("cars-count");
/* ---------- утиліти ---------- */

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function pick(list, seed) {
  return list[seed % list.length];
}

function generateDealerData(make, model) {
  const seed = hashString(`${make}-${model}`);
  const fuel = pick(FUEL_TYPES, seed);
  const transmission = pick(TRANSMISSIONS, seed >> 2);
  const year = 2021 + (seed % 6); 
  const basePrice = 15000 + (seed % 70000);
  const price = Math.round(basePrice / 100) * 100;
  const mileage = year === 2026 ? seed % 500 : 5000 + (seed % 120000);
  return { fuel, transmission, year, price, mileage };
}

function formatUSD(value) {
  return new Intl.NumberFormat("uk-UA", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

/* ---------- vPIC API ---------- */

async function loadModelsForMake(make) {
  if (activeAbortController) activeAbortController.abort();
  activeAbortController = new AbortController();
  const { signal } = activeAbortController;

  state.status = "loading";
  render();

  try {
    const url = `${VPIC_API}/getmodelsformake/${encodeURIComponent(make)}?format=json`;
    const res = await fetch(url, { signal });

    if (!res.ok) throw new Error(`vPIC API помилка ${res.status}`);
    const data = await res.json();

    if (!data.Results || data.Results.length === 0) {
      state.status = "empty";
      state.errorMessage = `Моделі для марки «${make}» не знайдено.`;
      state.listings = [];
      render();
      return;
    }

    // Беремо перші 12 моделей для кращої сітки
    state.listings = data.Results.slice(0, 12).map((m) => ({
      id: m.Model_ID,
      make,
      model: m.Model_Name,
      ...generateDealerData(make, m.Model_Name),
    }));
    state.status = "success";
    render();
  } catch (err) {
    if (err.name === "AbortError") return;
    state.status = "error";
    state.errorMessage = "Не вдалося завантажити дані з NHTSA vPIC.";
    state.listings = [];
    render();
  }
}

/* ---------- ПОКРАЩЕНИЙ UNSPLASH API (Пошук Марка + Модель) ---------- */

async function getCarImage(make, model) {
  const cacheKey = `${make}-${model}`.toLowerCase();
  if (imageCache.has(cacheKey)) return imageCache.get(cacheKey);

  // Красивий заглушковий фон, якщо Unsplash недоступний
  const fallbackUrl = `https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80`;
  const fallback = {
    url: fallbackUrl,
    alt: `${make} ${model}`,
    author: "Unsplash Car",
    authorLink: "#"
  };

  if (!UNSPLASH_ACCESS_KEY) {
    imageCache.set(cacheKey, fallback);
    return fallback;
  }

  try {
    // Шукаємо конкретно за запитом "Toyota Camry car" замість просто "Toyota car"
    const searchQuery = `${make} ${model} car`;
    const url = `${UNSPLASH_API}?query=${encodeURIComponent(searchQuery)}&per_page=1&orientation=landscape`;
    
    const res = await fetch(url, {
      headers: { Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}` },
    });

    if (res.status === 401 || res.status === 403) {
      console.warn("Unsplash: Ліміт вичерпано або невірний ключ. Використовуємо фолбек.");
      imageCache.set(cacheKey, fallback);
      return fallback;
    }

    const data = await res.json();
    const photo = data?.results?.[0];

    // Якщо конкретну модель не знайдено, спробуємо знайти загальне фото марки
    if (!photo) {
      const genericUrl = `${UNSPLASH_API}?query=${encodeURIComponent(make + " car")}&per_page=1&orientation=landscape`;
      const genericRes = await fetch(genericUrl, {
        headers: { Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}` },
      });
      const genericData = await genericRes.json();
      const genericPhoto = genericData?.results?.[0];
      
      if (!genericPhoto) throw new Error();
      
      const resGeneric = {
        url: genericPhoto.urls.small,
        alt: genericPhoto.alt_description || `${make} car`,
        author: genericPhoto.user?.name || "",
        authorLink: genericPhoto.user?.links?.html || "#",
      };
      imageCache.set(cacheKey, resGeneric);
      return resGeneric;
    }

    const result = {
      url: photo.urls.small,
      alt: photo.alt_description || `${make} ${model}`,
      author: photo.user?.name || "",
      authorLink: photo.user?.links?.html || "#",
    };
    
    imageCache.set(cacheKey, result);
    return result;
  } catch (err) {
    imageCache.set(cacheKey, fallback);
    return fallback;
  }
}

/* ---------- Рендеринг ---------- */

const gridEl = document.getElementById("grid");
const makeSelect = document.getElementById("make-select");
const fuelSelect =
document.getElementById("fuel-select");

const sidebarFuel =
document.getElementById("sidebar-fuel");

const cardTemplate = document.getElementById("card-template");
const skeletonTemplate = document.getElementById("skeleton-template");
const emptyTemplate = document.getElementById("empty-template");

function populateMakeSelect() {
  makeSelect.innerHTML = "";
  for (const make of POPULAR_MAKES) {
    const opt = document.createElement("option");
    opt.value = make;
    opt.textContent = make;
    makeSelect.appendChild(opt);
  }
  makeSelect.value = state.make;
}

function getVisibleListings() {
  let result = state.listings;
  if (state.fuelFilter !== "Усі") {
    result = result.filter((l) => l.fuel === state.fuelFilter);
  }
  if (state.sortOrder === "price-asc") {
    result = [...result].sort((a, b) => a.price - b.price);
  } else if (state.sortOrder === "price-desc") {
    result = [...result].sort((a, b) => b.price - a.price);
  }
  return result;
}

function renderSkeletons(count) {
  gridEl.innerHTML = "";
  for (let i = 0; i < count; i++) {
    gridEl.appendChild(skeletonTemplate.content.cloneNode(true));
  }
}

function renderEmpty(message, showRetry) {
  gridEl.innerHTML = "";
  const node = emptyTemplate.content.cloneNode(true);
  node.querySelector(".empty-text").textContent = message;
  const retryBtn = node.querySelector(".retry-button");
  if (showRetry) {
    retryBtn.addEventListener("click", () => loadModelsForMake(state.make));
  } else {
    retryBtn.remove();
  }
  gridEl.appendChild(node);
}

function fillCard(node, listing) {
  node.querySelector(".plate").textContent = listing.year;
  node.querySelector(".fuel-tag").textContent = listing.fuel;
  node.querySelector(".car-name").textContent = `${listing.make} ${listing.model}`;
  node.querySelector(".transmission-value").textContent = listing.transmission;
  node.querySelector(".mileage-value").textContent = `${listing.mileage.toLocaleString("uk-UA")} км`;
  node.querySelector(".price").textContent = formatUSD(listing.price);

  const img = node.querySelector(".image");
  const credit = node.querySelector(".photo-credit");

  // Передаємо і Марку, і Модель для точного пошуку картинок
  getCarImage(listing.make, listing.model).then((image) => {
    if (!image) return;
    img.src = image.url;
    img.alt = image.alt;
    img.classList.add("loaded");
    if (image.author && image.authorLink !== "#") {
      credit.href = `${image.authorLink}?utm_source=autodrive&utm_medium=referral`;
      credit.textContent = `📸 ${image.author}`;
      credit.classList.add("visible");
    }
  });
}

function renderListings(listings) {
  gridEl.innerHTML = "";
  if (listings.length === 0) {
    renderEmpty("Немає авто, що відповідають обраному фільтру.", false);
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const listing of listings) {
    const node = cardTemplate.content.cloneNode(true);
    fillCard(node, listing);
    fragment.appendChild(node);
  }
  carsCount.textContent =
`Знайдено ${listings.length} автомобілів`;
  gridEl.appendChild(fragment);
}

function render() {
  if (state.status === "loading") {
    renderSkeletons(4);
    return;
  }
  if (state.status === "error" || state.status === "empty") {
    renderEmpty(state.errorMessage, true);
    return;
  }
  if (state.status === "success") {
    renderListings(getVisibleListings());
  }
}

/* ---------- Івенти ---------- */
makeSelect.addEventListener("change", (e) => {
  state.make = e.target.value;
  loadModelsForMake(state.make);
});



// sortSelect.addEventListener("change", (e) => {
//   state.sortOrder = e.target.value;
//   render();
// });

// Старт
populateMakeSelect();
loadModelsForMake(state.make);

function changeFuel(value){

    state.fuelFilter=value;

    render();

}

fuelSelect.addEventListener("change",(e)=>{

    changeFuel(e.target.value);

});

sidebarFuel.addEventListener("change",(e)=>{

    changeFuel(e.target.value);

});
