import { Routes, Route } from "react-router-dom";
import Home from "../pages/Home";
import Login from "../pages/Login";
import Register from "../pages/Register";
import EmailVerified from "../pages/EmailVerified";
import Stores from "../pages/Stores";
import StorePage from "../pages/StorePage";
import ProductsPage from "../pages/ProductsPage";
import ProductPage from "../pages/ProductPage";
import AdminDashboard from "../pages/dashboard/admin/Dashboard";
import CartPage from "../pages/CartPage";
import RoleRoute from "./RoleRoute";
import { ADMIN_AND_SELLER } from "@/constants/enums";
import { useAuthStoreSync } from "@/hooks/useAuthStoreSync";

function App() {
  useAuthStoreSync();

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/stores" element={<Stores />} />
      <Route path="/stores/:storeId" element={<StorePage />} />
      <Route path="/products" element={<ProductsPage />} />
      <Route path="/product/:productId" element={<ProductPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/email-verified" element={<EmailVerified />} />
      <Route
        element={
          <RoleRoute allowedRoles={ADMIN_AND_SELLER} redirectTo="/" />
        }
      >
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>
    </Routes>
  );
}

export default App;
