import { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FiHome,
  FiUser,
  FiSettings,
  FiLogOut,
  FiMenu,
  FiChevronDown,
  FiBell,
  FiActivity,
  FiClock,
  FiCalendar,
  FiLink,
  FiClipboard,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import nodeApi from "../nodeApi";
import api from "../axios";

export default function DashboardLayout({ children }) {
  const { token, user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchNotifications = async () => {
    try {
      const response = await nodeApi.get("/api/notifications", {
        headers: authHeaders,
      });
      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unread_count || 0);
    } catch (error) {
      console.error("Error loading notifications", error);
    }
  };

  useEffect(() => {
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, [token]);

  const handleLogout = async () => {
    try {
      await api.post("/logout", {}, { headers: authHeaders });
    } catch (error) {
      console.error("Logout request failed", error);
    }
    logout();
    navigate("/login");
  };

  const markAsRead = async (id) => {
    try {
      await nodeApi.patch(`/api/notifications/${id}/read`, {}, { headers: authHeaders });
      fetchNotifications();
    } catch (error) {
      console.error("Unable to mark notification as read", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await nodeApi.post("/api/notifications/read-all", {}, { headers: authHeaders });
      fetchNotifications();
    } catch (error) {
      console.error("Unable to mark notifications as read", error);
    }
  };

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-md px-3 py-2 transition ${
      isActive
        ? "bg-indigo-100 text-indigo-600 border-l-4 border-indigo-500"
        : "text-gray-700 hover:bg-gray-100"
    }`;

  return (
    <div className="flex h-screen bg-gray-100">
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-20"
        } bg-white shadow-xl flex flex-col transition-all duration-300 overflow-hidden`}
      >
        <div className="flex items-center justify-center p-4 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold text-lg">
          {sidebarOpen ? "PM APP" : "PM"}
        </div>

        <nav className="flex-1 p-4 space-y-2 text-sm font-medium">
          <NavLink to="/dashboard" className={navClass}>
            <FiHome />
            {sidebarOpen && "Dashboard"}
          </NavLink>

          <NavLink to="/projects" className={navClass}>
            <FiUser />
            {sidebarOpen && "Projects"}
          </NavLink>

          <NavLink to="/tasks" className={navClass}>
            <FiSettings />
            {sidebarOpen && "Tasks"}
          </NavLink>

          <NavLink to="/calendar" className={navClass}>
            <FiCalendar />
            {sidebarOpen && "Calendar"}
          </NavLink>

          <NavLink to="/tracker" className={navClass}>
            <FiClock />
            {sidebarOpen && "Tracker"}
          </NavLink>

          <NavLink to="/activity" className={navClass}>
            <FiActivity />
            {sidebarOpen && "Activity"}
          </NavLink>

          <NavLink to="/jira" className={navClass}>
            <FiLink />
            {sidebarOpen && "Jira"}
          </NavLink>

          <NavLink to="/screening" className={navClass}>
            <FiClipboard />
            {sidebarOpen && "Screening"}
          </NavLink>

          <NavLink to="/profile" className={navClass}>
            <FiUser />
            {sidebarOpen && "Profile"}
          </NavLink>
        </nav>
      </aside>

      <div className="flex-1 flex flex-col">
        <header className="backdrop-blur-md bg-white/80 shadow-md sticky top-0 p-4 flex justify-between items-center z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-gray-700 focus:outline-none"
            >
              <FiMenu size={24} />
            </button>
            <h2 className="text-lg font-semibold text-gray-800">
              Project Management App
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setDropdownOpen(false);
                }}
                className="relative text-gray-700 focus:outline-none"
              >
                <FiBell size={22} />
                {unreadCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full px-1.5">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg py-2 max-h-96 overflow-auto">
                  <div className="flex items-center justify-between px-4 py-2 border-b">
                    <p className="font-medium text-gray-800">Notifications</p>
                    <button onClick={markAllAsRead} className="text-xs text-indigo-600">
                      Mark all read
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="px-4 py-3 text-sm text-gray-500">No notifications</p>
                  ) : (
                    notifications.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => markAsRead(item.id)}
                        className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${
                          item.read_at ? "opacity-70" : "bg-indigo-50"
                        }`}
                      >
                        <p className="text-sm font-medium text-gray-800">{item.title}</p>
                        <p className="text-xs text-gray-600">{item.message}</p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => {
                  setDropdownOpen(!dropdownOpen);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2 md:gap-3 focus:outline-none"
              >
                <img
                  src="https://i.pravatar.cc/40"
                  alt="User Avatar"
                  className="w-10 h-10 rounded-full border"
                />
                <span className="hidden md:flex items-center text-gray-700 font-medium gap-1">
                  Welcome, {user?.name || "User"}
                  {user?.is_guest && (
                    <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">Guest</span>
                  )}
                  <FiChevronDown
                    className={`transition-transform duration-200 ${
                      dropdownOpen ? "rotate-180" : "rotate-0"
                    }`}
                  />
                </span>
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-40 bg-white rounded-md shadow-lg py-2">
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate("/profile");
                    }}
                    className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100"
                  >
                    Profile
                  </button>
                  <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 flex items-center gap-2">
                    <FiLogOut /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {user?.is_guest && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-2 text-sm text-amber-800">
            You are browsing as a guest. This workspace is temporary. Register to keep your work.
          </div>
        )}

        <main className="p-6 overflow-auto bg-gray-50 flex-1">{children}</main>
      </div>
    </div>
  );
}
