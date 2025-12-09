import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useEffect } from "react";
import toast from "react-hot-toast";

import Button from "../components/Button";
import { checkLoginFormData } from "../lib/utils/checkLoginFormData";
import { setAuth } from "../lib/reducers/authSlice";
import { loginUser } from "../lib/services/UserService";
import type { RootState } from "../store";

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { loginStatus, accessToken } = useSelector((state: RootState) => state.auth);

  // Redirect if already logged in
  useEffect(() => {
    if (loginStatus && accessToken) {
      toast.success("You are already logged in");
      navigate("/flash-sale");
    }
  }, [loginStatus, accessToken, navigate]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    // Get form data
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData);
    
    // Check if form data is valid
    if (!checkLoginFormData(data)) {
      return;
    }

    try {
      // Login service
      const response = await loginUser(data.email as string);

      if (response && response.accessToken) {
        // Dispatch action to set access token
        dispatch(setAuth({
          accessToken: response.accessToken,
          refreshToken: response.refreshToken
        }));

        toast.success("You logged in successfully");
        navigate("/flash-sale");
      } else {
        toast.error("Login failed. Please try again.");
      }
    } catch (error) {
      console.error("Login error:", error);
      toast.error("Login failed. Please check your connection and try again.");
    }
  };

  return (
    <div className="max-w-screen-2xl mx-auto flex items-center justify-center">
      <form
        onSubmit={handleLogin}
        className="max-w-5xl mx-auto flex flex-col gap-5 max-sm:gap-3 items-center justify-center max-sm:px-5 px-10 py-12 min-h-screen"
      >
        <h2 className="text-5xl text-center mb-5 font-thin max-md:text-4xl max-sm:text-3xl max-[450px]:text-xl max-[450px]:font-normal">
          Welcome Back! Login here:
        </h2>
        <div className="flex flex-col gap-2 w-full">
          <div className="flex flex-col gap-1">
            <input
              type="email"
              className="bg-white border border-black text-xl py-2 px-3 w-full outline-none max-[450px]:text-base"
              placeholder="Enter email address"
              name="email"
              required
            />
          </div>
        </div>
        <Button type="submit" text="Login" mode="brown" />
      </form>
    </div>
  );
};

export default Login;