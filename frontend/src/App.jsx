import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Menu from "./pages/Menu.jsx";
import Reservations from "./pages/Reservations.jsx";
import About from "./pages/About.jsx";
import Gallery from "./pages/Gallery.jsx";
import AdminApp from "./pages/admin/AdminApp.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="admin" element={<AdminApp />} />
      {/* FR-4: Provide navigation links to Menu, Reservations, About Us, and Gallery pages. */}
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="menu" element={<Menu />} />
        <Route path="reservations" element={<Reservations />} />
        <Route path="about" element={<About />} />
        <Route path="gallery" element={<Gallery />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  );
}
