import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import api from "../axios";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import {
  apiErrorMessage,
  apiFieldErrors,
  hasErrors,
  validatePasswordChange,
  validateProfile,
} from "../validation";

export default function Profile() {
  const { token, user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [emailNotifications, setEmailNotifications] = useState(user?.email_notifications ?? true);
  const [emailLogs, setEmailLogs] = useState([]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileErrors, setProfileErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setName(response.data.name);
        setEmail(response.data.email);
        setEmailNotifications(Boolean(response.data.email_notifications));
        updateUser(response.data);

        const logsResponse = await api.get("/email-logs", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEmailLogs(logsResponse.data);
      } catch (error) {
        toast.error("Unable to load profile");
      }
    };

    fetchProfile();
  }, [token]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validateProfile({ name, email });
    setProfileErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    setSavingProfile(true);

    try {
      const response = await api.put(
        "/profile",
        { name, email, email_notifications: emailNotifications },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      updateUser(response.data.user);
      toast.success(response.data.message);
    } catch (error) {
      setProfileErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Failed to update profile"));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validatePasswordChange({
      current_password: currentPassword,
      password,
      password_confirmation: passwordConfirmation,
    });
    setPasswordErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    setSavingPassword(true);

    try {
      const response = await api.put(
        "/profile/password",
        {
          current_password: currentPassword,
          password,
          password_confirmation: passwordConfirmation,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCurrentPassword("");
      setPassword("");
      setPasswordConfirmation("");
      setPasswordErrors({});
      toast.success(response.data.message);
    } catch (error) {
      setPasswordErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Failed to update password"));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 bg-gray-50 min-h-screen space-y-6">
        <div className="w-full bg-white shadow-md rounded-lg p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Profile</h2>
          {user?.is_guest && (
            <p className="mb-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
              This is a guest session. Register a full account if you want to keep this workspace.
            </p>
          )}
          <form noValidate className="space-y-4 w-full" onSubmit={handleProfileSubmit}>
            <div>
              <label className="block text-sm font-medium text-gray-700">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
              />
              <FieldError message={profileErrors.name} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
              />
              <FieldError message={profileErrors.email} />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
              />
              Email notifications
            </label>
            <div className="flex gap-3">
              <button
                type="submit"
                className="bg-blue-600 text-white py-2 px-4 rounded-md shadow hover:bg-blue-700 transition"
              >
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const response = await api.post("/email-logs/test", {}, {
                      headers: { Authorization: `Bearer ${token}` },
                    });
                    toast.success(response.data.message);
                    const logsResponse = await api.get("/email-logs", {
                      headers: { Authorization: `Bearer ${token}` },
                    });
                    setEmailLogs(logsResponse.data);
                  } catch (error) {
                    toast.error(error.response?.data?.message || "Unable to send test email");
                  }
                }}
                className="bg-indigo-600 text-white py-2 px-4 rounded-md shadow hover:bg-indigo-700 transition"
              >
                Send Test Email
              </button>
            </div>
          </form>
        </div>

        <div className="w-full bg-white shadow-md rounded-lg p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Email Log</h2>
          {emailLogs.length === 0 ? (
            <p className="text-gray-500">No emails sent yet</p>
          ) : (
            <div className="space-y-3">
              {emailLogs.map((log) => (
                <div key={log.id} className="border rounded-md p-3">
                  <p className="font-medium text-gray-800">{log.subject}</p>
                  <p className="text-sm text-gray-600">{log.body}</p>
                  <p className="text-xs text-gray-500 mt-1">{log.status} · {new Date(log.created_at).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="w-full bg-white shadow-md rounded-lg p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Change Password</h2>
          <form noValidate className="space-y-4 w-full" onSubmit={handlePasswordSubmit}>
            <div>
              <label className="block text-sm font-medium text-gray-700">Current Password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
              />
              <FieldError message={passwordErrors.current_password} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">New Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
              />
              <FieldError message={passwordErrors.password} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Confirm New Password</label>
              <input
                type="password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
              />
              <FieldError message={passwordErrors.password_confirmation} />
            </div>
            <button
              type="submit"
              className="bg-indigo-600 text-white py-2 px-4 rounded-md shadow hover:bg-indigo-700 transition"
            >
              {savingPassword ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
