import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { toast } from "react-toastify";
import api from "../axios";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../validation";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleGuestLogin = async () => {
    setGuestLoading(true);
    try {
      const response = await api.post("/guest-login");
      login(response.data.token, response.data.user);
      toast.success(response.data.message);
      setIsOpen(false);
      navigate("/dashboard");
    } catch (error) {
      toast.error(apiErrorMessage(error, "Unable to start a guest session"));
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="text-sm w-full">
      <nav className="relative h-[70px] flex items-center justify-between px-6 md:px-16 lg:px-24 xl:px-32 py-4 bg-white text-gray-900 shadow">
        <Link to="/" className="text-2xl font-bold text-violet-600">
          PM-APP
        </Link>

        <div className="hidden md:flex items-center gap-4">
          <Link to="/login" className="text-gray-700 hover:text-violet-600">
            Login
          </Link>
          <button
            type="button"
            onClick={handleGuestLogin}
            disabled={guestLoading}
            className="text-gray-700 hover:text-violet-600"
          >
            {guestLoading ? "Starting..." : "Guest login"}
          </button>
          <Link
            to="/register"
            className="bg-violet-600 text-white px-5 py-2 rounded-full hover:bg-violet-700 transition"
          >
            Register
          </Link>
        </div>

        <button
          aria-label="menu-btn"
          type="button"
          className="menu-btn inline-block md:hidden active:scale-90 transition"
          onClick={() => setIsOpen(!isOpen)}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="30"
            height="30"
            viewBox="0 0 30 30"
          >
            <path d="M3 7a1 1 0 1 0 0 2h24a1 1 0 1 0 0-2zm0 7a1 1 0 1 0 0 2h24a1 1 0 1 0 0-2zm0 7a1 1 0 1 0 0 2h24a1 1 0 1 0 0-2z" />
          </svg>
        </button>

        {isOpen && (
          <div className="mobile-menu absolute top-[70px] left-0 w-full bg-white shadow-sm p-6 md:hidden">
            <ul className="flex flex-col space-y-4 text-lg">
              <li>
                <Link to="/login" className="text-sm" onClick={() => setIsOpen(false)}>
                  Login
                </Link>
              </li>
              <li>
                <button type="button" className="text-sm" onClick={handleGuestLogin} disabled={guestLoading}>
                  {guestLoading ? "Starting..." : "Guest login"}
                </button>
              </li>
              <li>
                <Link to="/register" className="text-sm" onClick={() => setIsOpen(false)}>
                  Register
                </Link>
              </li>
            </ul>
          </div>
        )}
      </nav>
    </div>
  );
}
