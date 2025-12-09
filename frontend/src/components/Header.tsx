import { HiOutlineUser } from "react-icons/hi2";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useState } from "react";
import toast from "react-hot-toast";

import { clearAuth } from "../lib/reducers/authSlice";
import type { RootState } from "../store";

const Header = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { loginStatus } = useSelector((state: RootState) => state.auth);
  const [showLogout, setShowLogout] = useState(false);

  const handleLogout = () => {
    dispatch(clearAuth());
    setShowLogout(false);
    navigate("/");
    toast.success("You have logged out successfully");
  };

  const handleSetShowLogout = (value: boolean) => {
    setShowLogout(value);
  };

  return (
    <>
      <header className="max-w-screen-2xl flex text-center justify-between items-center py-4 px-5 text-black mx-auto max-sm:px-5 max-[400px]:px-3 top-0 left-0 right-0">
        <div> </div>
        <Link
          to="/"
          className="text-4xl font-light tracking-[1.08px] max-sm:text-3xl max-[400px]:text-2xl"
        >
          FLASH SALE
        </Link>
        <div className="flex gap-4 items-center max-sm:gap-2">
          <div className="relative">
            {loginStatus && (
              <button onClick={() => handleSetShowLogout(!showLogout)}>
                <HiOutlineUser className="text-2xl max-sm:text-xl" />
              </button>
            )}
            {showLogout && (
              <button 
                className="absolute right-0 top-full mt-2 px-4 py-2 bg-white border border-gray-200 rounded shadow-lg flex items-center gap-2" 
                onClick={handleLogout}
              >
                <HiOutlineUser className="text-lg" />
                Logout
              </button>
            )}
          </div>
        </div>
      </header>
    </>
  );
};

export default Header;