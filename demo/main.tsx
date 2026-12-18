import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import LocalizedApp from "@/components/localized-app";
import "@/app/globals.css";
function Demo() {
  const [route, setRoute] = useState(location.hash);
  useEffect(() => {
    const changed = () => setRoute(location.hash);
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  return <LocalizedApp key={route === "#/admin" ? "admin" : "player"} admin={route === "#/admin"} />;
}
createRoot(document.getElementById("root")!).render(<Demo />);
