import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { SnackBarProvider } from "@/components/common/SnackBar";
import { AppBootstrap } from "@/context/AppBootstrap";
import { ThemeProvider } from "@/lib/theme";
import App from "@/App";
import "@/styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <SnackBarProvider>
        <AppBootstrap>
          <App />
        </AppBootstrap>
      </SnackBarProvider>
    </ThemeProvider>
  </StrictMode>,
);
