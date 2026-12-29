import { createMasthead } from "./masthead.mjs";

const container = document.querySelector(".masthead");
let masthead;
const paint = () => {
  const style = getComputedStyle(document.documentElement);
  const color = name => style.getPropertyValue(`--color-${name}`).trim();
  masthead?.setColors([color("text"), color("text-muted"), color("background")]);
};
const mount = () => {
  try {
    masthead = createMasthead(container);
    paint();
  } catch (error) {
    console.error(error);
    const alert = container.querySelector("[role=alert]");
    alert.hidden = false;
    alert.textContent = `Unable to render the masthead: ${error.message}`;
    container.querySelector("button").hidden = true;
  }
};
for (const name of ["palette", "mode"]) {
  document.getElementById(name).addEventListener("change", event => {
    document.documentElement.dataset[name] = event.target.value;
    paint();
  });
}
mount();
window.addEventListener("pagehide", () => {
  masthead?.dispose();
  masthead = undefined;
});
window.addEventListener("pageshow", () => {
  if (!masthead) mount();
});
