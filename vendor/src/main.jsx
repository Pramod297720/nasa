import { StrictMode, useEffect } from "react";
import ReactDOM from "react-dom/client";
import "./index.css";

import App from "./app/App";

const rootElement = document.getElementById("root");
if (rootElement && !rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
