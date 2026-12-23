// The page and its second language are rendered at build time.
const alternate = document.querySelector("#translation");
const system = matchMedia("(prefers-color-scheme: dark)");
let dark = system.matches;
let page = document.querySelector(".site");
let nav, toggle, links;

function setTheme(value) {
  dark = value;
  page.classList.toggle("dark", dark);
  page.classList.toggle("light", !dark);
}
system.addEventListener("change", () => setTheme(system.matches));

function setMenu(open) {
  if (!toggle) return;
  nav.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  if (open) nav.querySelector("a")?.focus({ preventScroll: true });
}

function highlight() {
  if (!toggle) return;
  let current =
    links.findLast(
      ({ section }) => section.getBoundingClientRect().top < 145,
    ) || links[0];
  if (
    scrollY > 0 &&
    innerHeight + scrollY >= document.documentElement.scrollHeight - 3
  ) {
    const requested = links.find(({ link }) => link.hash === location.hash);
    current =
      requested && requested.section.getBoundingClientRect().top >= 80
        ? requested
        : links.at(-1);
  }
  if (current.link.getAttribute("aria-current") === "true") return;
  for (const { link } of links)
    link.setAttribute("aria-current", String(link === current.link));
  toggle.querySelector("span").textContent = current.link.textContent;
}

function init() {
  nav = page.querySelector("nav");
  toggle = page.querySelector(".menu");
  links = Array.from(nav.querySelectorAll("a"), (link) => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  }));
  page.querySelector(".year").textContent = new Date().getFullYear();
  document.documentElement.lang = page.lang;
  document.title = page.dataset.title;
  document.querySelector('meta[name="description"]').content =
    page.dataset.description;
  setTheme(dark);
  highlight();
}

function switchLanguage() {
  const anchor = Array.from(
    page.querySelectorAll("main section, main section > div[id]"),
  ).findLast((el) => el.getBoundingClientRect().top < 120);
  const top = anchor?.getBoundingClientRect().top;
  const next = alternate.content.firstElementChild;
  const studies = next.querySelectorAll(".case");
  page.querySelectorAll(".case").forEach((d, i) => (studies[i].open = d.open));
  page.replaceWith(next);
  alternate.content.append(page);
  page = next;
  init();
  page.querySelector(".language").focus({ preventScroll: true });
  if (anchor) {
    const target = document.getElementById(anchor.id);
    window.scrollBy({
      top: target.getBoundingClientRect().top - top,
      behavior: "instant",
    });
  }
}

document.addEventListener("click", (event) => {
  const control = event.target.closest("a,button");
  if (!control) return;
  if (control === toggle) return setMenu(!nav.classList.contains("open"));
  setMenu(false);
  if (control.matches(".language")) switchLanguage();
  if (control.matches(".theme-switch")) setTheme(!dark);
});
function dismiss(event) {
  if (
    nav.classList.contains("open") &&
    !nav.contains(event.target) &&
    !toggle.contains(event.target)
  )
    setMenu(false);
}
document.addEventListener("pointerdown", dismiss);
document.addEventListener("focusin", dismiss);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    toggle.focus({ preventScroll: true });
  }
});
init();
window.addEventListener("scroll", highlight, { passive: true });
window.addEventListener("resize", highlight);
window.addEventListener("hashchange", highlight);
document.fonts.ready.then(highlight);
