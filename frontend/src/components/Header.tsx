import { HiOutlineUser } from "react-icons/hi2";
import { Link, useNavigate } from "react-router-dom";
import { store } from "../store";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

const Header = () => {
  const [showAccount, setShowAccount] = useState(store.getState().auth.loginStatus);
  const [showLogout, setShowLogout] = useState(store.getState().logout.showLogout);
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("user");
    setShowAccount(false);
    handleSetShowLogout(false);

    navigate("/");
    toast.success("You have logged out successfully");
  };

  const handleSetShowLogout = (value: boolean) => {
    setShowLogout(value);
  };

  useEffect(() => {
    const unsubscribe = store.subscribe(() => {
      setShowAccount(store.getState().auth.loginStatus);
      setShowLogout(store.getState().logout.showLogout);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (user) {
      toast.success("You are already logged in");
      navigate("/flash-sale");
    }
    else {
      toast.error("Please log in to access flash sale products");
      navigate("/");
    }
  }, [navigate]);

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
          {showAccount && (<button onClick={() => handleSetShowLogout(!showLogout)}>
            <HiOutlineUser className="text-2xl max-sm:text-xl" />
          </button>
          )}
          {showLogout && (
            <button className="absolute right-0 top-full mt-2 px-4 py-2 bg-white border border-gray-200 rounded shadow-lg flex items-center gap-2" onClick={handleLogout}>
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
