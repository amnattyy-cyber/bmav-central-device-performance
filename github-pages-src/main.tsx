import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Home from "../app/page";
import MongkolDashboard from "../app/mongkol-dashboard";
import BmavPerformance from "../app/bmav-performance";
import OverviewAll from "../app/overview-all";
import TolConnect from "../app/tol-connect";
import Feedback from "../app/feedback";
import WeekPortion from "../app/week-portion";
import "../app/globals.css";

const root = document.getElementById("root");

if (!root) {
  throw new Error("Dashboard root element was not found");
}

function DashboardRouter() {
  const [route, setRoute] = useState(() => window.location.hash);
  useEffect(() => {
    const syncRoute = () => setRoute(window.location.hash);
    window.addEventListener("hashchange", syncRoute);
    return () => window.removeEventListener("hashchange", syncRoute);
  }, []);
  if (route === "#/mongkol") return <MongkolDashboard />;
  if (route === "#/performance") return <BmavPerformance />;
  if (route === "#/overview") return <OverviewAll />;
  if (route === "#/tol") return <TolConnect />;
  if (route === "#/week-portion") return <WeekPortion />;
  if (route === "#/feedback-post") return <Feedback kind="POST" />;
  if (route === "#/feedback-tol") return <Feedback kind="TOL" />;
  return <Home />;
}

createRoot(root).render(<React.StrictMode><DashboardRouter /></React.StrictMode>);
