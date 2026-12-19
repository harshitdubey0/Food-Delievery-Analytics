"use strict";

const DAY_MS = 24 * 60 * 60 * 1000;
const CITIES = ["New York", "Brooklyn", "Austin", "Chicago", "Los Angeles"];
const CUISINES = ["Italian", "Asian", "Mexican", "American"];
const RESTAURANTS = [
  "Little Olive", "Nori House", "Taco Garden", "Sunday Table", "Golden Wok",
  "Pasta & Co.", "Greenhouse Kitchen", "Bluebird Diner", "Rice Paper", "Market Street Grill"
];
const FIRST_NAMES = ["Alex", "Sam", "Taylor", "Morgan", "Riley", "Casey", "Jamie", "Drew", "Avery", "Jordan", "Cameron", "Quinn", "Robin", "Skyler", "Reese"];
const LAST_NAMES = ["Parker", "Reed", "Morgan", "Brooks", "Hayes", "Bennett", "Cole", "Miller", "Rivera", "Kim", "Patel", "Diaz", "Bailey", "Turner", "Woods"];
const CUISINE_COLORS = ["#82a95a", "#c0d79b", "#e8c38d", "#dde3d8"];
const random = (() => {
  let seed = 746219;
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
})();
const state = { days: 30, city: "all", metric: "revenue", breakdown: "cuisine", query: "", showAll: false, toastTimer: null };
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const compactCurrency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });
const numberFormat = new Intl.NumberFormat("en-US");
const today = new Date();
today.setHours(0, 0, 0, 0);

function randomItem(items) {
  return items[Math.floor(random() * items.length)];
}

function makeOrders() {
  const orders = [];
  for (let offset = 179; offset >= 0; offset -= 1) {
    const date = new Date(today.getTime() - offset * DAY_MS);
    const dailyCount = 8 + Math.floor(random() * 9) + (date.getDay() === 5 || date.getDay() === 6 ? 4 : 0);
    for (let index = 0; index < dailyCount; index += 1) {
      const n = random();
      const status = n < 0.065 ? "Cancelled" : n < 0.11 ? "Preparing" : n < 0.18 ? "On the way" : "Delivered";
      const hour = 10 + Math.floor(random() * 13);
      const minute = Math.floor(random() * 60);
      const createdAt = new Date(date.getTime() + (hour * 60 + minute) * 60 * 1000);
      const firstName = randomItem(FIRST_NAMES);
      const lastName = randomItem(LAST_NAMES);
      const amount = Math.round((18 + random() * 56 + (random() > 0.82 ? 18 : 0)) * 100) / 100;
      const deliveryMinutes = 21 + Math.floor(random() * 32);
      orders.push({
        id: `FD-${String(1000 + orders.length)}`,
        name: `${firstName} ${lastName}`,
        restaurant: randomItem(RESTAURANTS),
        city: randomItem(CITIES),
        cuisine: randomItem(CUISINES),
        amount,
        status,
        createdAt,
        deliveryMinutes,
        onTime: deliveryMinutes <= 40,
        channel: random() > 0.57 ? "Mobile app" : "Web"
      });
    }
  }
  return orders.sort((a, b) => b.createdAt - a.createdAt);
}

const orders = makeOrders();
const $ = (selector) => document.querySelector(selector);

function currentOrders(days = state.days, city = state.city) {
  const start = new Date(today.getTime() - (days - 1) * DAY_MS);
  return orders.filter((order) => order.createdAt >= start && order.createdAt < today.getTime() + DAY_MS && (city === "all" || order.city === city));
}

function completed(ordersToSummarize) {
  return ordersToSummarize.filter((order) => order.status === "Delivered");
}

function amountTotal(ordersToSummarize) {
  return completed(ordersToSummarize).reduce((sum, order) => sum + order.amount, 0);
}

function percentChange(current, previous) {
  if (!previous) return current ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

function updateChange(id, value) {
  const element = $(`#${id}`);
  const rounded = Math.round(Math.abs(value));
  element.textContent = `${value >= 0 ? "↑" : "↓"} ${rounded}%`;
  element.classList.toggle("up", value >= 0);
  element.classList.toggle("down", value < 0);
}

function renderMetrics(selected, previous) {
  const delivered = completed(selected);
  const previousDelivered = completed(previous);
  const revenue = amountTotal(selected);
  const previousRevenue = amountTotal(previous);
  const aov = delivered.length ? revenue / delivered.length : 0;
  const previousAov = previousDelivered.length ? previousRevenue / previousDelivered.length : 0;
  const onTime = delivered.length ? delivered.filter((order) => order.onTime).length / delivered.length * 100 : 0;
  const previousOnTime = previousDelivered.length ? previousDelivered.filter((order) => order.onTime).length / previousDelivered.length * 100 : 0;

  $("#revenue-value").textContent = currency.format(revenue);
  $("#orders-value").textContent = numberFormat.format(delivered.length);
  $("#aov-value").textContent = currency.format(aov);
  $("#ontime-value").textContent = `${Math.round(onTime)}%`;
  updateChange("revenue-change", percentChange(revenue, previousRevenue));
  updateChange("orders-change", percentChange(delivered.length, previousDelivered.length));
  updateChange("aov-change", percentChange(aov, previousAov));
  updateChange("ontime-change", percentChange(onTime, previousOnTime));
}

function svgEscape(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function shortDate(date, includeMonth = false) {
  return new Intl.DateTimeFormat("en-US", { month: includeMonth ? "short" : undefined, day: "numeric" }).format(date);
}

function renderTrend(selected) {
  const delivered = completed(selected);
  const dayCount = state.days;
  const daily = Array.from({ length: dayCount }, (_, index) => {
    const date = new Date(today.getTime() - (dayCount - index - 1) * DAY_MS);
    const entries = selected.filter((order) => order.createdAt >= date && order.createdAt < date.getTime() + DAY_MS);
    return {
      date,
      value: state.metric === "revenue"
        ? entries.filter((order) => order.status === "Delivered").reduce((sum, order) => sum + order.amount, 0)
        : entries.length
    };
  });
  const total = state.metric === "revenue"
    ? delivered.reduce((sum, order) => sum + order.amount, 0)
    : selected.length;
  $("#chart-total").textContent = state.metric === "revenue" ? compactCurrency.format(total) : numberFormat.format(total);
  $("#chart-period").textContent = `Last ${state.days} days`;

  if (!selected.length) {
    $("#trend-chart").innerHTML = '<div class="chart-empty">No activity for this selection.</div>';
    $("#trend-chart").setAttribute("aria-label", "No order activity for selected filters");
    return;
  }

  const width = 720;
  const height = 190;
  const left = 43;
  const right = 12;
  const top = 12;
  const bottom = 25;
  const graphWidth = width - left - right;
  const graphHeight = height - top - bottom;
  const maxValue = Math.max(...daily.map((entry) => entry.value), 1) * 1.18;
  const points = daily.map((entry, index) => ({
    x: left + (daily.length === 1 ? graphWidth / 2 : index * graphWidth / (daily.length - 1)),
    y: top + graphHeight - entry.value / maxValue * graphHeight,
    ...entry
  }));
  const line = points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  const area = `${line} L${points.at(-1).x.toFixed(1)} ${top + graphHeight} L${points[0].x.toFixed(1)} ${top + graphHeight} Z`;
  const tickIndexes = [...new Set([0, Math.round((dayCount - 1) / 3), Math.round((dayCount - 1) * 2 / 3), dayCount - 1])];
  const ticks = [0, 1, 2, 3].map((index) => {
    const y = top + index * graphHeight / 3;
    const labelValue = maxValue * (1 - index / 3);
    const label = state.metric === "revenue" ? compactCurrency.format(labelValue) : numberFormat.format(Math.round(labelValue));
    return `<line class="chart-gridline" x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"/><text class="chart-axis-label" x="${left - 8}" y="${y + 3}" text-anchor="end">${svgEscape(label)}</text>`;
  }).join("");
  const dateLabels = tickIndexes.map((index) => {
    const point = points[index];
    return `<text class="chart-axis-label" x="${point.x}" y="${height - 3}" text-anchor="${index === 0 ? "start" : index === dayCount - 1 ? "end" : "middle"}">${shortDate(point.date, state.days > 14)}</text>`;
  }).join("");
  const marker = points[points.length - 1];
  const svg = `<svg viewBox="0 0 ${width} ${height}" role="presentation" aria-hidden="true"><defs><linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#87a96a" stop-opacity=".2"/><stop offset="100%" stop-color="#87a96a" stop-opacity="0"/></linearGradient></defs>${ticks}<path class="chart-area" d="${area}"/><path class="chart-line" d="${line}"/><circle class="chart-point" cx="${marker.x}" cy="${marker.y}" r="4"/>${dateLabels}</svg>`;
  $("#trend-chart").innerHTML = svg;
  $("#trend-chart").setAttribute("aria-label", `Daily ${state.metric} trend for the last ${state.days} days`);
}

function renderCuisine(selected) {
  const categories = state.breakdown === "cuisine" ? CUISINES : ["Mobile app", "Web"];
  const counts = categories.map((category) => ({
    category,
    count: selected.filter((order) => order.status === "Delivered" &&
      (state.breakdown === "cuisine" ? order.cuisine : order.channel) === category).length
  }));
  const total = counts.reduce((sum, item) => sum + item.count, 0);
  $("#donut-total").textContent = numberFormat.format(total);
  $("#breakdown-subtitle").textContent = state.breakdown === "cuisine" ? "Order mix by cuisine." : "How customers place orders.";
  if (!total) {
    $("#cuisine-donut").style.background = "#e7ebe4";
    $("#cuisine-donut").setAttribute("aria-label", "No completed orders to break down");
  } else {
    let degree = 0;
    const stops = counts.map((item, index) => {
      const start = degree;
      degree += item.count / total * 360;
      const color = state.breakdown === "cuisine" ? CUISINE_COLORS[index] : CUISINE_COLORS[index === 0 ? 0 : 2];
      return `${color} ${start.toFixed(1)}deg ${degree.toFixed(1)}deg`;
    });
    $("#cuisine-donut").style.background = `conic-gradient(${stops.join(", ")})`;
    $("#cuisine-donut").setAttribute("aria-label", `Completed orders by ${state.breakdown}: ${counts.map((item) => `${item.category} ${Math.round(item.count / total * 100)} percent`).join(", ")}`);
  }
  $("#cuisine-legend").innerHTML = counts.map((item, index) => {
    const share = total ? Math.round(item.count / total * 100) : 0;
    const color = state.breakdown === "cuisine" ? CUISINE_COLORS[index] : CUISINE_COLORS[index === 0 ? 0 : 2];
    return `<div class="legend-row"><span class="legend-swatch" style="background:${color}"></span><span class="legend-name">${item.category}</span><span class="legend-share">${share}%</span></div>`;
  }).join("");
}

function initials(name) {
  return name.split(" ").map((part) => part[0]).slice(0, 2).join("");
}

function renderOrders(selected) {
  const query = state.query.trim().toLowerCase();
  const filtered = selected.filter((order) => !query || [order.id, order.name, order.restaurant, order.city].some((value) => value.toLowerCase().includes(query)));
  const visible = filtered.slice(0, state.showAll ? 20 : 6);
  const statusClass = { Delivered: "delivered", "On the way": "on-the-way", Preparing: "preparing", Cancelled: "cancelled" };
  $("#orders-table").innerHTML = visible.length ? visible.map((order, index) => {
    const avatarClass = `avatar-${index % 4}`;
    return `<tr><td class="order-id">#${order.id}</td><td><span class="customer-cell"><span class="customer-avatar ${avatarClass}">${initials(order.name)}</span>${order.name}</span></td><td>${order.restaurant}</td><td>${order.city}</td><td>${currency.format(order.amount)}</td><td><span class="status-pill status-${statusClass[order.status]}">${order.status}</span></td></tr>`;
  }).join("") : '<tr><td colspan="6" class="empty-row">No orders match your search.</td></tr>';
  $("#table-count").textContent = `Showing ${visible.length} of ${filtered.length} orders`;
  $("#view-all").innerHTML = state.showAll ? 'Show fewer <span aria-hidden="true">↑</span>' : 'View all orders <span aria-hidden="true">→</span>';
}

function renderOperations(selected) {
  const todaysOrders = selected.filter((order) => order.createdAt >= today);
  const deliveredToday = completed(todaysOrders);
  const averageMinutes = deliveredToday.length
    ? Math.round(deliveredToday.reduce((sum, order) => sum + order.deliveryMinutes, 0) / deliveredToday.length)
    : 0;
  const cancelledToday = todaysOrders.filter((order) => order.status === "Cancelled").length;
  const cancellationRate = todaysOrders.length ? cancelledToday / todaysOrders.length * 100 : 0;
  const cityCounts = CITIES.map((city) => ({
    city,
    count: completed(todaysOrders).filter((order) => order.city === city).length
  })).sort((a, b) => b.count - a.count);
  $("#delivery-time").textContent = averageMinutes ? `${averageMinutes} min` : "—";
  $(".green-fill").style.width = `${Math.min(averageMinutes / 35 * 100, 100)}%`;
  $("#cancellation-rate").textContent = `${cancellationRate.toFixed(1)}%`;
  $("#cancellation-bar").style.width = `${Math.min(cancellationRate * 10, 100)}%`;
  $("#top-city").textContent = cityCounts[0]?.count ? cityCounts[0].city : "—";
  $("#top-city-detail").textContent = cityCounts[0]?.count
    ? `${cityCounts[0].count} completed orders today`
    : "Based on completed orders";
}

function render() {
  const selected = currentOrders();
  const previousStart = new Date(today.getTime() - (state.days * 2 - 1) * DAY_MS);
  const previousEnd = new Date(today.getTime() - (state.days - 1) * DAY_MS);
  const previous = orders.filter((order) =>
    order.createdAt >= previousStart && order.createdAt < previousEnd &&
    (state.city === "all" || order.city === state.city)
  );
  renderMetrics(selected, previous);
  renderTrend(selected);
  renderCuisine(selected);
  renderOrders(selected);
  renderOperations(selected);
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

function exportCsv() {
  const selected = currentOrders();
  if (!selected.length) {
    showToast("No orders available to export for these filters.");
    return;
  }
  const columns = ["order_id", "customer", "restaurant", "city", "cuisine", "amount_usd", "status", "created_at", "delivery_minutes", "channel"];
  const rows = selected.map((order) => [
    order.id, order.name, order.restaurant, order.city, order.cuisine,
    order.amount.toFixed(2), order.status, order.createdAt.toISOString(),
    order.deliveryMinutes, order.channel
  ]);
  const csv = [columns, ...rows].map((row) =>
    row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
  ).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `dispatch-orders-${state.city === "all" ? "all-cities" : state.city.toLowerCase().replaceAll(" ", "-")}-${state.days}d.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast(`Exported ${selected.length} orders to CSV.`);
}

$("#city-filter").addEventListener("change", (event) => {
  state.city = event.target.value;
  state.showAll = false;
  render();
});
$("#period-filter").addEventListener("change", (event) => {
  state.days = Number(event.target.value);
  state.showAll = false;
  render();
});
document.querySelectorAll(".segment").forEach((button) => {
  if (button.dataset.metric) {
    button.addEventListener("click", () => {
      state.metric = button.dataset.metric;
      document.querySelectorAll("[data-metric]").forEach((segment) => {
        const active = segment === button;
        segment.classList.toggle("active", active);
        segment.setAttribute("aria-pressed", String(active));
      });
      renderTrend(currentOrders());
    });
  }
  if (button.dataset.breakdown) {
    button.addEventListener("click", () => {
      state.breakdown = button.dataset.breakdown;
      document.querySelectorAll("[data-breakdown]").forEach((segment) => {
        const active = segment === button;
        segment.classList.toggle("active", active);
        segment.setAttribute("aria-pressed", String(active));
      });
      renderCuisine(currentOrders());
    });
  }
});
$("#order-search").addEventListener("input", (event) => {
  state.query = event.target.value;
  state.showAll = false;
  renderOrders(currentOrders());
});
$("#view-all").addEventListener("click", (event) => {
  event.preventDefault();
  state.showAll = !state.showAll;
  renderOrders(currentOrders());
});
$("#export-button").addEventListener("click", exportCsv);

$("#current-year").textContent = String(today.getFullYear());
render();
