"use strict";

const header = document.querySelector(".site-head");
const navigation = document.querySelector("#site-nav");
const navToggle = document.querySelector(".nav-toggle");
const narrowHeader = matchMedia("(max-width: 820px)");

function setMenu(open) {
  navToggle.setAttribute("aria-expanded", String(open));
  navigation.hidden = narrowHeader.matches && !open;
}

function syncHeader() {
  if (narrowHeader.matches) {
    navToggle.hidden = false;
    if (navigation.contains(document.activeElement)) navToggle.focus();
  } else {
    navigation.hidden = false;
    if (document.activeElement === navToggle) navigation.querySelector("a").focus();
    navToggle.hidden = true;
  }
  setMenu(false);
}

function compactHeader() {
  const compact = header.classList.contains("compacted");
  header.classList.toggle("compacted", window.scrollY > (compact ? 4 : 24));
}

header.classList.add("enhanced");
syncHeader();
compactHeader();
narrowHeader.addEventListener("change", syncHeader);
window.addEventListener("scroll", compactHeader, { passive: true });
navToggle.addEventListener("click", () => setMenu(navToggle.getAttribute("aria-expanded") === "false"));
header.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    navToggle.focus();
  }
});

document.addEventListener("pointerdown", (event) => {
  if (!header.contains(event.target) && navToggle.getAttribute("aria-expanded") === "true") {
    if (navigation.contains(document.activeElement)) navToggle.focus();
    setMenu(false);
  }
});

function activateFilters(container, update, initial = "all") {
  const controls = Array.from(container.querySelectorAll("[data-filter]"));
  function choose(value) {
    controls.forEach((control) => {
      control.setAttribute("aria-pressed", String(value === control.dataset.filter));
    });
    update(value);
  }
  controls.forEach((control) => control.addEventListener("click", () => choose(control.dataset.filter)));
  choose(controls.some((control) => control.dataset.filter === initial) ? initial : "all");
  return choose;
}

function normalizeDish(value) {
  return value.toLocaleLowerCase().replace(/thalipeeth|thalipeet/gu, "thalipeet");
}

for (const menu of document.querySelectorAll("[data-menu]")) {
  const tools = menu.querySelector(".filter-tools");
  const search = tools.querySelector("input");
  const groups = Array.from(menu.querySelectorAll("[data-category]"));
  const status = menu.querySelector("[role=status]");
  let category = "all";
  function filterMenu() {
    const terms = normalizeDish(search.value).trim().split(/\s+/u);
    let count = 0;
    groups.forEach((group) => {
      let matching = 0;
      group.querySelectorAll("[data-dish]").forEach((dish) => {
        const name = normalizeDish(dish.querySelector("strong").textContent);
        dish.hidden = (category !== "all" && group.dataset.category !== category)
          || !terms.every((term) => name.includes(term));
        if (!dish.hidden) matching++;
      });
      group.hidden = matching === 0;
      count += matching;
    });
    status.textContent = count ? `${count} ${count === 1 ? "dish" : "dishes"} found` : "No dishes match your search and category.";
  }

  tools.hidden = false;
  const categoryParam = new URLSearchParams(location.search).get("category");
  const initialCategory = menu.id === "daily" ? categoryParam || "Snacks" : "all";
  const selectCategory = activateFilters(tools, (value) => {
    category = value;
    filterMenu();
  }, initialCategory);
  search.addEventListener("input", () => {
    if (search.value.trim()) selectCategory("all");
    else filterMenu();
  });
}

const gallery = document.querySelector("[data-gallery]");
const viewer = document.querySelector(".viewer");
if (gallery && viewer && typeof viewer.showModal === "function") {
  const items = Array.from(gallery.querySelectorAll(".thumb"));
  const controls = gallery.querySelector(".gallery-filters");
  const status = gallery.querySelector("[role=status]");
  const enlarged = viewer.querySelector("img");
  const caption = viewer.querySelector("figcaption");
  const previous = viewer.querySelector("[data-prev]");
  const next = viewer.querySelector("[data-next]");
  let visible = items;
  let index = 0;
  let opener;

  function renderPhoto() {
    const item = visible[index];
    enlarged.src = item.href;
    enlarged.alt = item.querySelector("img").alt;
    caption.textContent = `${item.dataset.caption} · ${index + 1} of ${visible.length}`;
    previous.disabled = next.disabled = visible.length < 2;
  }

  function step(direction) {
    index = (index + direction + visible.length) % visible.length;
    renderPhoto();
  }

  controls.hidden = false;
  activateFilters(controls, (value) => {
    items.forEach((item) => { item.hidden = value !== "all" && item.dataset.category !== value; });
    visible = items.filter((item) => !item.hidden);
    status.textContent = `${visible.length} ${visible.length === 1 ? "photo" : "photos"} shown`;
  }, new URLSearchParams(location.search).get("category") || "Our Food");
  items.forEach((item) => item.addEventListener("click", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    opener = item;
    index = visible.indexOf(item);
    renderPhoto();
    viewer.showModal();
  }));
  previous.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  viewer.querySelector("[data-close]").addEventListener("click", () => viewer.close());
  viewer.addEventListener("close", () => opener?.focus());
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
}

for (const form of document.querySelectorAll("[data-enquiry]")) {
  const draft = form.querySelector(".draft");
  const draftTitle = draft.querySelector("h3");
  const draftText = draft.querySelector("pre");
  const destination = draft.querySelector("a");
  const requiredText = form.querySelectorAll("input[type=text][required], textarea[required]");
  const eventDate = form.querySelector("input[type=date]");
  const phone = form.querySelector("[data-phone]");
  const phoneError = phone && document.getElementById(phone.getAttribute("aria-describedby").split(" ").at(-1));
  let showPhoneError = false;

  function validatePhone() {
    if (!phone) return;
    const value = phone.value.trim();
    const digits = value.replace(/\D/g, "").length;
    let error = "";
    if (!value) {
      error = "Enter your phone number.";
    } else if (digits < 7 || digits > 15 || !/^\+?(?:[\d -]|\(\d+\))+$/u.test(value)) {
      error = "Enter a phone number with 7 to 15 digits. A leading +, spaces, brackets and hyphens are accepted.";
    }
    phone.setCustomValidity(error);
    if (showPhoneError && error) phone.setAttribute("aria-invalid", "true");
    else phone.removeAttribute("aria-invalid");
    phoneError.textContent = showPhoneError ? error : "";
  }

  function validate() {
    requiredText.forEach((field) => {
      field.setCustomValidity(field.value.trim() ? "" : "Please enter a value.");
    });
    if (eventDate) {
      const today = new Date();
      const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000);
      eventDate.min = localDate.toISOString().slice(0, 10);
    }
    validatePhone();
  }

  validate();
  form.querySelector("fieldset").disabled = false;
  phone?.addEventListener("invalid", () => {
    showPhoneError = true;
    validatePhone();
  });
  form.addEventListener("input", () => {
    validate();
    draft.hidden = true;
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    validate();
    if (!form.reportValidity()) return;

    const lines = Array.from(new FormData(form))
      .map(([name, value]) => [name, value.trim()])
      .filter(([, value]) => value)
      .map(([name, value]) => `${name}: ${value}`);
    const message = [`Hello Bhagwat’s Food! I have a ${form.dataset.enquiry.toLowerCase()}.`, "", ...lines].join("\n");
    const url = new URL(destination.href);
    url.searchParams.set("text", message);
    destination.href = url.href;
    draftText.textContent = message;
    draft.hidden = false;
    draftTitle.focus();
  });
}

// Keep anchors usable without JavaScript. Enhancement shows one section at a time.
for (const nav of document.querySelectorAll("[data-switch]")) {
  const links = Array.from(nav.querySelectorAll("a"));
  const panels = links.map((link) => document.getElementById(link.hash.slice(1)));
  let active = -1;

  function update(animate = false) {
    const target = document.getElementById(location.hash.slice(1));
    const index = panels.findIndex((panel) => panel === target || (target && panel.contains(target)));
    const next = Math.max(index, 0);
    if (active !== next) {
      panels.forEach((panel, i) => {
        panel.hidden = i !== next;
        panel.classList.toggle("panel-enter", animate && i === next);
      });
      links.forEach((link, i) => {
        if (i === next) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
      active = next;
    }
    return index >= 0 ? target : null;
  }

  links.forEach((link) => link.addEventListener("click", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (location.hash === link.hash) return;
    history.pushState(null, "", link.hash);
    update(true);
  }));

  window.addEventListener("hashchange", () => {
    const target = update(true);
    if (target && !panels.includes(target)) target.scrollIntoView();
    else if (target && !links.some((link) => link === document.activeElement)) target.scrollIntoView();
  });
  update();
}

// Luxury Heritage: accessible dish details; no invented descriptions or prices.
if (document.querySelector('[data-dish]') && typeof HTMLDialogElement !== 'undefined') {
  const dialog = document.createElement('dialog');
  dialog.className = 'dish-dialog'; dialog.setAttribute('aria-labelledby','dish-title');
  dialog.innerHTML = '<button type="button" class="button outline close-dish">Close</button><img alt="" hidden><h2 id="dish-title"></h2><p class="dish-description"></p><a class="button" href="https://app.khanakhajana.co.in/bhafoods">Order online</a>';
  document.body.append(dialog);
  let opener;
  for (const dish of document.querySelectorAll('[data-dish]')) {
    const name = dish.querySelector('strong'); if (!name) continue;
    const button = document.createElement('button'); button.type='button'; button.className='dish-quick'; button.setAttribute('aria-label',`View details for ${name.textContent}`);
    dish.querySelector(".dish-copy").append(button);
    button.addEventListener('click',()=>{
      opener=button; dialog.querySelector('h2').textContent=name.textContent;
      const image=dish.querySelector('img'), target=dialog.querySelector('img'); target.hidden=!image;
      if(image){target.src=image.dataset.detailSrc || image.src;target.alt=image.alt;}else{target.removeAttribute('src');target.alt='';}
      const description=dish.querySelector('p'); dialog.querySelector('.dish-description').textContent=description?.textContent || 'Contact our kitchen for availability and further details.';
      const festive=Boolean(dish.closest('#festive')); const link=dialog.querySelector('a');link.href=festive?'https://wa.me/918143281181?text='+encodeURIComponent('Hello Bhagwat’s Food! I would like to enquire about '+name.textContent):'https://app.khanakhajana.co.in/bhafoods';link.textContent=festive?'Enquire on WhatsApp':'Order online';
      dialog.showModal();dialog.querySelector('button').focus();
    });
  }
  dialog.querySelector('button').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>opener?.focus());
}
