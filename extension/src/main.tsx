import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Popup } from "./popup";
import "./styles.css";

// First paint waits for the bundled fonts (a few ms from disk): drawn in a fallback first, the banner reflowed when
// Geist landed and My jobs jumped. A font that fails to load doesn't hold the popup back.
Promise.all([document.fonts.load('500 14px "Geist"'), document.fonts.load('20px "Geist Serif"')])
  .catch(() => {})
  .then(() =>
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <Popup />
      </StrictMode>,
    ),
  );
