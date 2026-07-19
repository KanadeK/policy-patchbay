import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Patchbay } from "./features/Patchbay";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Patchbay />
  </StrictMode>,
);
