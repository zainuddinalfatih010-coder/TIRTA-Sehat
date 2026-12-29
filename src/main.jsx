import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/parts.css";
import "./styles/home.css";
import "./styles/land.css";
import "./styles/watch.css";
import "./styles/solutions.css";
import "./styles/packages.css";
import "./styles/report.css";
import "./styles/guide.css";
import "./styles/dock.css";
import "./styles/short-phone.css";
import "./styles/medium.css";
import { App } from "./App.jsx";

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
