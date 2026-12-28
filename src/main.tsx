import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App, { resetHomeOnReload } from "./App";
import "@fontsource-variable/fredoka/wght.css";
import "@fontsource-variable/caveat/wght.css";
import "./styles.css";
import "./motion.css";
import "./journey.css";

resetHomeOnReload();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
