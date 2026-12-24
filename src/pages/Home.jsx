import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../axios";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../validation";

function Home() {
  const [guestLoading, setGuestLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleGuestLogin = async () => {
    setGuestLoading(true);
    try {
      const response = await api.post("/guest-login");
      login(response.data.token, response.data.user);
      toast.success(response.data.message);
      navigate("/dashboard");
    } catch (error) {
      toast.error(apiErrorMessage(error, "Unable to start a guest session"));
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <header className="bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 text-white">
        <div className="container mx-auto px-6 py-20 md:py-28 text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight mb-6">
            Manage Your Projects and Tasks
          </h1>
          <p className="text-lg text-gray-200 max-w-2xl mx-auto mb-8">
            Plan projects, track tasks, log time, and stay on top of deadlines in one place.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="inline-block bg-white text-indigo-700 font-semibold px-8 py-3 rounded-lg shadow-lg hover:bg-gray-100 transition"
            >
              Get Started
            </Link>
            <Link
              to="/login"
              className="inline-block border border-white px-8 py-3 rounded-lg hover:bg-white hover:text-indigo-700 transition"
            >
              Login
            </Link>
            <button
              type="button"
              onClick={handleGuestLogin}
              disabled={guestLoading}
              className="inline-block bg-indigo-900/40 border border-white/70 px-8 py-3 rounded-lg hover:bg-white hover:text-indigo-700 transition"
            >
              {guestLoading ? "Starting guest session..." : "Continue as Guest"}
            </button>
          </div>
        </div>
      </header>

      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="bg-white rounded-xl shadow p-8">
              <h2 className="text-xl font-semibold mb-3 text-indigo-600">Projects</h2>
              <p className="text-gray-600">
                Create projects, set priorities, and follow progress through to completion.
              </p>
            </div>
            <div className="bg-white rounded-xl shadow p-8">
              <h2 className="text-xl font-semibold mb-3 text-indigo-600">Tasks</h2>
              <p className="text-gray-600">
                Add tasks, update status, leave comments, and keep due dates visible.
              </p>
            </div>
            <div className="bg-white rounded-xl shadow p-8">
              <h2 className="text-xl font-semibold mb-3 text-indigo-600">Tracker</h2>
              <p className="text-gray-600">
                Track time, review overdue work, and see how each project is moving.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-gray-900 text-gray-400 py-8 mt-auto">
        <div className="container mx-auto px-6 text-center">
          <p className="text-sm">
            © {new Date().getFullYear()} PM-APP. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default Home;
