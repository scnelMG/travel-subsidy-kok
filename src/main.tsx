import { TDSMobileAITProvider } from "@toss/tds-mobile-ait";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App.tsx";
import "./index.css";
import { installSafeAreaInsetsConstantHandler } from "./platform/safeArea.ts";

installSafeAreaInsetsConstantHandler();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TDSMobileAITProvider brandPrimaryColor="#0064FF">
      <App />
    </TDSMobileAITProvider>
  </StrictMode>,
);
