import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import "./styles.css";

registerSW({ immediate: true });

const html = document.documentElement;
html.lang = "am";
html.setAttribute("translate", "no");
html.classList.add("notranslate");
document.body.setAttribute("translate", "no");
document.body.classList.add("notranslate");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
