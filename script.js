/* ==========================================================
   SHARED / NAVIGATION STATE
   ========================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const currentPath = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach((link) => {
    if (link.getAttribute("href") === currentPath) {
      link.classList.add("active");
    }
  });

  // Route page initializers
  if (document.getElementById("pantry-page")) initPantryPage();
  if (document.getElementById("donate-page")) initDonatePage();
  if (document.getElementById("impact-page")) initImpactPage();
});

/* ==========================================================
   PAGE: PANTRY & RECIPE MATCHER (GENUINE JS LOGIC)
   ========================================================== */
const hardcodedRecipes = [
  {
    name: "Hearty Vegetable & Lentil Stew",
    ingredients: ["carrots", "spinach", "potatoes", "lentils", "tomatoes", "onions"],
    instructions: "Saute onions, add root vegetables, lentils and simmer with crushed tomatoes."
  },
  {
    name: "Classic Shakshuka / Skillet Eggs",
    ingredients: ["tomatoes", "eggs", "onions", "capsicum", "bread"],
    instructions: "Simmer spiced tomato sauce and poach eggs directly in the bubbling skillet."
  },
  {
    name: "Golden Bread & Butter Pudding",
    ingredients: ["bread", "milk", "eggs", "butter", "sugar", "apples"],
    instructions: "Layer stale bread with milk-egg custard and bake until puffed and crisp."
  },
  {
    name: "Garden Veggie Fried Rice",
    ingredients: ["rice", "carrots", "capsicum", "onions", "eggs", "beans"],
    instructions: "Wok-toss leftover cold rice with diced vegetables and a quick scrambled egg."
  },
  {
    name: "Creamy Potato & Greens Mash",
    ingredients: ["potatoes", "spinach", "milk", "butter", "cheese"],
    instructions: "Boil and crush potatoes with hot milk, folding in chopped tender greens."
  },
  {
    name: "Quick Fruit & Yogurt Parfait",
    ingredients: ["apples", "bananas", "yogurt", "honey", "oats"],
    instructions: "Dice ripe fruits and layer with unsweetened yogurt and toasted oats."
  }
];

let userPantry = [
  { id: 1, name: "tomatoes", days: 1 },
  { id: 2, name: "bread", days: 2 },
  { id: 3, name: "spinach", days: 3 },
  { id: 4, name: "milk", days: 5 },
  { id: 5, name: "potatoes", days: 12 }
];

function initPantryPage() {
  const form = document.getElementById("pantry-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("food-name");
    const daysInput = document.getElementById("food-days");

    const name = nameInput.value.trim().toLowerCase();
    const days = parseInt(daysInput.value, 10);

    if (!name || isNaN(days)) return;

    userPantry.push({ id: Date.now(), name, days });
    nameInput.value = "";
    daysInput.value = "";

    renderPantry();
  });

  renderPantry();
}

function renderPantry() {
  const listEl = document.getElementById("pantry-list");
  if (!listEl) return;

  // 1. Sort by urgency (soonest-expiring first)
  userPantry.sort((a, b) => a.days - b.days);

  listEl.innerHTML = "";
  if (userPantry.length === 0) {
    listEl.innerHTML = `<li class="mono-tag" style="padding:1rem; text-align:center;">Pantry is empty.</li>`;
  }

  userPantry.forEach((item) => {
    let badgeClass = "badge-green";
    let statusText = `${item.days} days left`;
    if (item.days <= 1) {
      badgeClass = "badge-red";
      statusText = item.days <= 0 ? "Expires today!" : "1 day left (urgent)";
    } else if (item.days <= 3) {
      badgeClass = "badge-yellow";
      statusText = `${item.days} days left (soon)`;
    }

    const li = document.createElement("li");
    li.className = "item-row";
    li.innerHTML = `
      <div>
        <strong style="text-transform: capitalize; font-size:1.05rem;">${item.name}</strong>
      </div>
      <div style="display:flex; align-items:center; gap:0.75rem;">
        <span class="freshness-badge ${badgeClass}">${statusText}</span>
        <button class="btn btn-secondary" style="padding:0.2rem 0.5rem; font-size:0.75rem;" onclick="removePantryItem(${item.id})">✕</button>
      </div>
    `;
    listEl.appendChild(li);
  });

  updateRecipeMatches();
}

window.removePantryItem = function(id) {
  userPantry = userPantry.filter((item) => item.id !== id);
  renderPantry();
};

function updateRecipeMatches() {
  const resultsContainer = document.getElementById("recipe-matches");
  if (!resultsContainer) return;

  const pantryNames = userPantry.map((i) => i.name.toLowerCase());

  // Dynamic Heuristic Score:
  // Higher weight for matched ingredients that expire sooner: Urgency Weight = 1 / (days + 1)
  const scoredRecipes = hardcodedRecipes.map((recipe) => {
    let score = 0;
    let matchCount = 0;

    recipe.ingredients.forEach((ing) => {
      const found = userPantry.find((p) => p.name.toLowerCase().includes(ing) || ing.includes(p.name.toLowerCase()));
      if (found) {
        matchCount++;
        score += 10 + (1 / (found.days + 1)) * 20; // Urgency weighted points
      }
    });

    return { ...recipe, score, matchCount };
  });

  // Sort descending by score and pick top 3
  scoredRecipes.sort((a, b) => b.score - a.score);
  const topMatches = scoredRecipes.slice(0, 3);

  resultsContainer.innerHTML = "";
  topMatches.forEach((r) => {
    const card = document.createElement("div");
    card.className = "recipe-card";

    const tagsHtml = r.ingredients
      .map((ing) => {
        const isMatched = pantryNames.some((p) => p.includes(ing) || ing.includes(p));
        return `<span class="ing-tag ${isMatched ? "matched" : ""}">${ing} ${isMatched ? "✓" : ""}</span>`;
      })
      .join("");

    card.innerHTML = `
      <h4>
        <span>${r.name}</span>
        <span class="mono-tag" style="color:var(--terracotta); font-size:0.85rem;">Matches ${r.matchCount}/${r.ingredients.length}</span>
      </h4>
      <p style="font-size:0.9rem; color:var(--text-muted); margin:0.4rem 0;">${r.instructions}</p>
      <div class="ingredient-tags">${tagsHtml}</div>
    `;
    resultsContainer.appendChild(card);
  });
}

/* ==========================================================
   PAGE: DONATE & REAL HAVERSINE MATCHER
   ========================================================== */
const localCentres = [
  { name: "Hope Mission Shelter", lat: 9.9925, lng: 76.3012, address: "MG Road North", capacity: "High" },
  { name: "Community Care Kitchen", lat: 10.0158, lng: 76.3419, address: "Kakkanad Sector 2", capacity: "Medium" },
  { name: "Seva Food Relief Hub", lat: 9.9687, lng: 76.2921, address: "South Railway Stn Rd", capacity: "High" },
  { name: "St. Jude Night Refuge", lat: 10.0284, lng: 76.3082, address: "Edappally Toll", capacity: "Low" },
  { name: "Karuna Children's Home", lat: 9.9412, lng: 76.3211, address: "Tripunithura", capacity: "Medium" },
  { name: "Annapoorna Urban Pantry", lat: 10.0401, lng: 76.3255, address: "Kalamassery Junction", capacity: "High" }
];

const areaCoordinates = {
  central: { lat: 9.9816, lng: 76.2999 },
  kakkanad: { lat: 10.0159, lng: 76.3419 },
  edappally: { lat: 10.0236, lng: 76.3116 },
  tripunithura: { lat: 9.9485, lng: 76.3388 }
};

function calculateHaversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function initDonatePage() {
  const form = document.getElementById("surplus-form");
  const staticListEl = document.getElementById("static-centres-list");

  // Render static collection centres
  if (staticListEl) {
    staticListEl.innerHTML = localCentres
      .map(
        (c) => `
      <div class="item-row" style="margin-bottom:0.5rem;">
        <div>
          <strong>${c.name}</strong>
          <div class="mono-tag" style="color:var(--text-muted); font-size:0.75rem;">${c.address}</div>
        </div>
        <span class="mono-tag" style="background:var(--bg-card); padding:0.2rem 0.5rem; border:1px solid var(--border-color);">Accepting Bulk</span>
      </div>
    `
      )
      .join("");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const area = document.getElementById("pickup-area").value;
    const hours = parseFloat(document.getElementById("food-hours").value);
    const qty = document.getElementById("food-qty").value;
    const type = document.getElementById("food-type").value;

    const donorCoord = areaCoordinates[area];
    if (!donorCoord || isNaN(hours)) return;

    // Calculate real Haversine distance and combined urgency score
    const scoredCentres = localCentres.map((centre) => {
      const distance = calculateHaversineKm(donorCoord.lat, donorCoord.lng, centre.lat, centre.lng);
      // Urgency priority score: Lower composite rank = higher dispatch priority
      // Composite = Distance (km) + (Hours remaining * 0.75)
      const dispatchScore = distance + hours * 0.75;
      return { ...centre, distance: distance.toFixed(1), dispatchScore };
    });

    scoredCentres.sort((a, b) => a.dispatchScore - b.dispatchScore);
    const topThree = scoredCentres.slice(0, 3);

    renderDispatchMatches(topThree, { type, qty, hours });
  });
}

function renderDispatchMatches(matches, details) {
  const container = document.getElementById("donation-matches");
  container.innerHTML = `<h3 style="margin-bottom:1rem;">Top 3 Matching Collection Centres</h3>`;

  matches.forEach((m, idx) => {
    const card = document.createElement("div");
    card.className = "match-result-card";
    const cardId = `pickup-slot-${idx}`;

    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start;">
        <div>
          <h4 style="font-size:1.2rem;">${m.name}</h4>
          <p class="mono-tag" style="color:var(--text-muted);">${m.address} • <strong>${m.distance} km away</strong></p>
        </div>
        <span class="freshness-badge badge-green">Est. ETA: ${(parseFloat(m.distance) * 4 + 10).toFixed(0)} mins</span>
      </div>
      <p style="font-size:0.85rem; margin:0.6rem 0;">Batch: ${details.qty} of ${details.type} (Safe for ~${details.hours}h)</p>
      <button class="btn" style="width:100%; margin-top:0.5rem;" onclick="confirmPickup('${cardId}', '${m.name}')">Confirm Pickup</button>
      <div id="${cardId}"></div>
    `;
    container.appendChild(card);
  });
}

window.confirmPickup = function(slotId, centreName) {
  const target = document.getElementById(slotId);
  const randomCode = "FW-" + Math.floor(100000 + Math.random() * 900000);
  target.innerHTML = `
    <div class="pickup-code-box">
      <div>✓ DISPATCH CONFIRMED TO ${centreName.toUpperCase()}</div>
      <div style="font-size:1.15rem; color:var(--terracotta); margin-top:0.3rem;">PICKUP PIN: ${randomCode}</div>
      <div style="font-size:0.75rem; font-weight:normal; color:var(--text-muted); margin-top:0.2rem;">Driver notified. Show this token on collection.</div>
    </div>
  `;
};

/* ==========================================================
   PAGE: IMPACT COUNTERS & CSS BAR CHART
   ========================================================== */
function initImpactPage() {
  // 1. Stat Counters Animation
  const counters = [
    { id: "counter-meals", target: 12450 },
    { id: "counter-kg", target: 6820 },
    { id: "counter-co2", target: 17050 }
  ];

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  counters.forEach((c) => {
    const el = document.getElementById(c.id);
    if (!el) return;

    if (prefersReducedMotion) {
      el.textContent = c.target.toLocaleString();
      return;
    }

    let start = 0;
    const duration = 1500;
    const stepTime = 20;
    const steps = duration / stepTime;
    const increment = c.target / steps;

    const timer = setInterval(() => {
      start += increment;
      if (start >= c.target) {
        el.textContent = c.target.toLocaleString();
        clearInterval(timer);
      } else {
        el.textContent = Math.floor(start).toLocaleString();
      }
    }, stepTime);
  });

  // 2. Bar Chart Animation
  setTimeout(() => {
    document.querySelectorAll(".bar").forEach((bar) => {
      const height = bar.getAttribute("data-height");
      bar.style.height = height + "%";
    });
  }, 200);
}