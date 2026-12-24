import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import nodeApi from "../nodeApi";
import { useAuth } from "../context/AuthContext";

export default function Activity() {
  const { token } = useAuth();
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActivity = async () => {
      try {
        const response = await nodeApi.get("/api/activity", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setActivity(response.data);
      } catch (error) {
        console.error("Error fetching activity:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchActivity();
  }, [token]);

  return (
    <DashboardLayout>
      <div className="p-6 bg-gray-50 min-h-screen">
        <h1 className="text-2xl font-semibold text-gray-800 mb-6">Activity</h1>

        {loading ? (
          <p className="text-grey-600">Loading activity.....</p>
        ) : activity.length === 0 ? (
          <p className="text-grey-600">No activity yet</p>
        ) : (
          <div className="bg-white shadow-md rounded-lg divide-y">
            {activity.map((item) => (
              <div key={item.id} className="p-4">
                <p className="font-medium text-gray-800">{item.description}</p>
                <p className="text-sm text-gray-500 mt-1">
                  {item.action} · {new Date(item.created_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
