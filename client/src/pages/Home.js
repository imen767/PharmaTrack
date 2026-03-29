import { NavLink, Outlet } from "react-router-dom";
import "..css/Home.css";

function Home() {
  return (
    <div className="layout">

      {/* MENU FIXE */}
      <aside className="sidebar">
        <div className="logo">🧪 Pharma</div>

        <nav className="menu">
          <NavLink to="/home" end>Dashboard</NavLink>
          <NavLink to="/home/products">Products</NavLink>
          <NavLink to="/home/transport">Transport Control</NavLink>
        </nav>
      </aside>

      {/* PARTIE DROITE VARIABLE */}
      <main className="content">
        <Outlet />
      </main>

    </div>
  );
}

export default Home;
