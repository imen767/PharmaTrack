import { useEffect, useState } from "react";
import api from "../services/api";
import "./Products.css";
import socket from "../services/socket";

export default function Products() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    api.get("/api/products")
      .then(res => setProducts(res.data))
      .catch(err => console.log(err));

      // 🔥 écouter socket
    socket.on("productAdded", (newProduct) => {
      setProducts(prev => [...prev, newProduct]);
    });
     // cleanup
    return () => {
      socket.off("productAdded");
    };
  }, []);


  return (
    <div className="products-page">
      <h1>📦 Products</h1>

      <div className="products-table">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Manufacturer</th>
              <th>Expiry Date</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p._id}>
                <td>{p.name}</td>
                <td>{p.manufacturer}</td>
                <td>{new Date(p.expiryDate).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
