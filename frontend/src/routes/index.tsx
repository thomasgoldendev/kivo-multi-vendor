import { Routes, Route } from "react-router-dom";
import PlatformHead from "@/components/PlatformHead";
import Home from "../pages/Home";
import Login from "../pages/Login";
import Register from "../pages/Register";
import EmailVerified from "../pages/EmailVerified";
import ForgotPassword from "../pages/ForgotPassword";
import ResetPassword from "../pages/ResetPassword";
import Stores from "../pages/Stores";
import StorePage from "../pages/StorePage";
import ProductsPage from "../pages/ProductsPage";
import ProductPage from "../pages/ProductPage";
import CartPage from "../pages/CartPage";
import CheckoutPage from "../pages/CheckoutPage";
import OrderSuccessPage from "../pages/OrderSuccessPage";
import UpgradePage from "../pages/UpgradePage";
import UpgradeSuccessPage from "../pages/UpgradeSuccessPage";
import RoleRoute from "./RoleRoute";
import { ADMIN_AND_SELLER } from "@/constants/enums";
import CraftEditorPage from "../pages/dashboard/seller/CraftEditorPage";
import { useAuthStoreSync } from "@/hooks/useAuthStoreSync";
import Dashboard from "../pages/dashboard/admin/Dashboard";
import CustomerDashboard from "../pages/dashboard/CustomerDashboard";
import SellerRulesPage from "../pages/SellerRulesPage";
import SellerApplicationPage from "../pages/SellerApplicationPage";

function App() {
  useAuthStoreSync();

  return (
    <>
      <PlatformHead />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/stores" element={<Stores />} />
        <Route path="/stores/:slug" element={<StorePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/product/:productId" element={<ProductPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-success" element={<OrderSuccessPage />} />
        <Route path="/upgrade" element={<UpgradePage />} />
        <Route path="/upgrade-success" element={<UpgradeSuccessPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/register" element={<Register />} />
        <Route path="/email-verified" element={<EmailVerified />} />
        <Route
          element={<RoleRoute allowedRoles={ADMIN_AND_SELLER} redirectTo="/" />}
        >
          <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/craft-editor/:slug" element={<CraftEditorPage />} />
        </Route>
        <Route
          element={<RoleRoute allowedRoles={["CUSTOMER"]} redirectTo="/" />}
        >
          <Route path="/my-account" element={<CustomerDashboard />} />
          <Route path="/become-a-seller/rules" element={<SellerRulesPage />} />
          <Route path="/become-a-seller/apply" element={<SellerApplicationPage />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;
