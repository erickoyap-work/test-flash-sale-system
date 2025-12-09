import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useNavigate, Outlet } from "react-router-dom";
import toast from "react-hot-toast";
import type { RootState } from "../store";

const ProtectedRoute = () => {
  const navigate = useNavigate();
  const { loginStatus, accessToken } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    if (!loginStatus || !accessToken) {
      const isLoggingOut = sessionStorage.getItem('isLoggingOut');
    
      if (!isLoggingOut) {
        toast.error("Please log in to access this page");
      }

      sessionStorage.removeItem('isLoggingOut');
      navigate("/");
    }
  }, [loginStatus, accessToken, navigate]);

  // If not authenticated, don't render children (will redirect in useEffect)
  if (!loginStatus || !accessToken) {
    return null;
  }

  // Render child routes
  return <Outlet />;
};

export default ProtectedRoute;