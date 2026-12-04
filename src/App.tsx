import { useEffect } from "react";
import { Landing } from "./pages/Landing";
import { Legal } from "./pages/Legal";
import { Studio } from "./pages/Studio";
import { useRoute } from "./router";

const TITLE = "SokeriID — Emergency lock screen & offline NFC medical ID";

export function App() {
  const route = useRoute().replace(/\/+$/, "");
  const isLegal = route === "/legal";
  const isStudio = route.startsWith("/studio");

  // One document, three pages: the title has to say which one you are on.
  useEffect(() => {
    document.title = isLegal ? "Legal & privacy · SokeriID" : isStudio ? "Studio · SokeriID" : TITLE;
  }, [isLegal, isStudio]);

  if (isLegal) return <Legal />;
  if (isStudio) return <Studio />;
  return <Landing />;
}
