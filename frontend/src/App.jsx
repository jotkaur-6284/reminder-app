import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home.jsx";
import NewReminder from "./pages/NewReminder.jsx";

export default function App() {
  return (
    <main className="screen">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/new" element={<NewReminder />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </main>
  );
}
