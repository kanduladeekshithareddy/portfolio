"use strict";

const page = document.documentElement;
const themeButton = document.querySelector(".theme");
const themeColor = document.querySelector('meta[name="theme-color"]');

function setTheme(theme) {
  const night = theme === "night";
  page.dataset.theme = theme;
  themeColor.content = night ? "#101112" : "#f7f4ee";
  themeButton.title = night ? "Switch to day mode" : "Switch to night mode";
  themeButton.setAttribute("aria-label", themeButton.title);
}

setTheme(page.dataset.theme || "day");
themeButton.addEventListener("click", () => {
  setTheme(page.dataset.theme === "night" ? "day" : "night");
  try {
    localStorage.setItem("dk-theme", page.dataset.theme);
  } catch {
    // Private browsing may block storage. Keep the selection for this page.
  }
});

const header = document.querySelector("header");
const menu = header.querySelector(".menu");
const nav = document.querySelector("#nav");
const compact = matchMedia("(max-width: 900px)");

function setMenu(open) {
  header.classList.toggle("expanded", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  menu.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
}

menu.addEventListener("click", () => setMenu(!header.classList.contains("expanded")));
compact.addEventListener("change", () => setMenu(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && header.classList.contains("expanded")) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener("click", event => {
  if (header.classList.contains("expanded") && !menu.contains(event.target)) setMenu(false);
});
document.addEventListener("focusin", event => {
  if (header.classList.contains("expanded") && event.target !== menu && !nav.contains(event.target)) {
    setMenu(false);
  }
});

const links = [...nav.querySelectorAll("a")];
const sections = links.map(link => document.querySelector(link.hash));
const heroScreen = document.querySelector(".hero-screen");
let current = nav.querySelector("[aria-current]");

function syncNavigation() {
  const marker = Math.max(header.offsetHeight + 12, innerHeight * 0.28);
  // The footer can be too short to reach the header at the end of the page.
  const atEnd = scrollY > 0 && scrollY + innerHeight >= page.scrollHeight - 2;
  let index = sections.length - 1;
  while (!atEnd && index > 0 && sections[index].getBoundingClientRect().top > marker) {
    index--;
  }
  if (index === 0 && Number(heroScreen.dataset.chapter) > 0) index = 1;
  header.classList.toggle("scrolled", scrollY > 30);
  if (current !== links[index]) {
    current?.removeAttribute("aria-current");
    current = links[index];
    current.setAttribute("aria-current", "location");
  }
}

new MutationObserver(syncNavigation).observe(heroScreen, { attributes: true, attributeFilter: ["data-chapter"] });
syncNavigation();
window.addEventListener("scroll", syncNavigation, { passive: true });
window.addEventListener("resize", syncNavigation);
window.addEventListener("pageshow", syncNavigation);

const dialog = document.querySelector("dialog");
const caseText = dialog.querySelector(".case-text");
const projects = [...document.querySelectorAll(".project")];
let projectIndex;

function showProject(index) {
  projectIndex = index;
  const template = projects[index].querySelector("template");
  caseText.replaceChildren(template.content.cloneNode(true));
  if (!dialog.open) {
    dialog.showModal();
  } else {
    // Announce the new title to keyboard and screen reader users.
    const title = caseText.querySelector("h2");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
  dialog.scrollTop = 0;
}

projects.forEach((project, index) => {
  project.querySelector(".open-project").addEventListener("click", () => showProject(index));
});
document.querySelectorAll(".chapter-details").forEach((button, index) => {
  button.addEventListener("click", () => showProject(index));
});
dialog.querySelector(".next").addEventListener("click", () => {
  showProject((projectIndex + 1) % projects.length);
});
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});

const email = document.querySelector("#email");
const copyStatus = document.querySelector(".email [role=status]");
let clearStatus;

document.querySelector("#copy").addEventListener("click", async () => {
  let copied = false;
  try {
    await navigator.clipboard.writeText(email.textContent);
    copied = true;
  } catch {
    // On local files the clipboard API may be unavailable. Leave the
    // address selected for manual copying if the browser blocks both APIs.
    const selection = window.getSelection();
    selection.selectAllChildren(email);
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    if (copied) selection.removeAllRanges();
  }
  copyStatus.textContent = copied ? "Email copied" : "Email selected. Use Copy to save it.";
  clearTimeout(clearStatus);
  clearStatus = setTimeout(() => { copyStatus.textContent = ""; }, copied ? 2200 : 5000);
});

document.querySelector("#year").textContent = new Date().getFullYear();