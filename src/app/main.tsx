// Former <link> stylesheets from public/reference-art, now in the bundle. Imported first so the cascade
// order is unchanged: they used to load before every bundled stylesheet.
import { t } from "../i18n";
import "./styles/01-page-art-and-panels.css";
import "./styles/02-panel-alignment.css";
import "./styles/03-plan-polish.css";
import "./styles/04-forms-and-landing.css";
import "./styles/05-soft-background.css";
import "./styles/06-studio-atmosphere.css";
import "./5-compare/comparison-workbench.css";
import "./styles/07-base-components.css";
import "./styles/08-dialogs-and-controls.css";
import "./styles/09-readability.css";
import "./styles/11-palette-and-lists.css";
import "./styles/12-scientific-inputs.css";
import "./styles/13-theme-layout.css";
import "./5-compare/scientific-charts.css";
import "./styles/14-workspace-panels.css";
import "./6-plan/plan-workbench.css";
import "./1-landing/project-landing.css";
import "./1-landing/landing-floor.css";
import "./styles/15-motion.css";
import "./styles/16-scrollbars.css";
import "./styles/17-page-backgrounds.css";
import "./styles/18-messages-and-hints.css";
import "./styles/19-layering.css";
import "./styles/20-desktop.css";

import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { planningFingerprint, snapshotPlan } from "../domain/planningEngine";
import { discardRetiredModelCache } from "../persistence/retiredModelCache";
import { TirtaMobileApp } from "./mobile/TirtaMobileApp";
import { currentDemoProject, setActiveComponents } from "./shared/productionBridge";
import { useGoldenProject } from "./shared/useGoldenProject";
import { TirtaHelpProvider } from "./shell/TirtaHelp";

// The mobile shell is the only UI now, on every screen size. DesktopApp (the old UI) is kept in the
// repo but no longer imported, so it is not shipped in the bundle.
function App() {
  return <MobileAppRoot />;
}

function MobileAppRoot() {
  const store = useGoldenProject();
  const [projectName, setProjectName] = useState("");
  const loadDemo = async (complete: boolean, uncertainty = false) => {
    const demo = setActiveComponents(currentDemoProject(complete, uncertainty), ["tank", "soak", "garden"]);
    if (complete && !uncertainty) {
      demo.selectedPlan = {
        definition: snapshotPlan(demo, ["tank", "soak", "garden"], "contoh-rencana", "Contoh rencana: tangki + resapan + rain garden"),
        decisionNote: t("Contoh pilihan untuk menunjukkan rencana yang sudah jadi. Bandingkan paket lain lalu pilih sendiri untuk proyek Anda."),
        reviewedInputFingerprint: planningFingerprint(demo),
      };
    }
    await store.create("Contoh TIRTA", demo);
  };
  const loadBlank = async () => {
    if (!projectName.trim()) return;
    await store.create(projectName);
  };
  return (
    <TirtaMobileApp
      store={store}
      projectName={projectName}
      setProjectName={setProjectName}
      onLoadDemo={loadDemo}
      onLoadBlank={loadBlank}
    />
  );
}

createRoot(document.getElementById("root")!).render(
  <TirtaHelpProvider>
    <App />
  </TirtaHelpProvider>,
);
void discardRetiredModelCache();

if (Capacitor.isNativePlatform()) {
  if ("serviceWorker" in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .then(async () => {
        if ("caches" in window) {
          const keys = await window.caches.keys();
          await Promise.all(keys.filter((k) => k.startsWith("tirta-")).map((k) => window.caches.delete(k)));
        }
        if (hadController) {
          window.location.reload();
        }
      })
      .catch(() => {
        /* Ignore cleanup errors */
      });
  }
} else if (import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker
    .register("/tirta-sw.js", { updateViaCache: "none" })
    .then((registration) => registration.update())
    .catch(() => {
      /* Saving remains available if offline installation is unavailable. */
    });
}
