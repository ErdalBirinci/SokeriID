import { Landing } from "./pages/Landing";
import { Studio } from "./pages/Studio";
import { useRoute } from "./router";

export function App() {
  const route = useRoute();
  const isStudio = route.replace(/\/+$/, "").startsWith("/studio");
  return isStudio ? <Studio /> : <Landing />;
}
