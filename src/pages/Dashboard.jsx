import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { FiCheckCircle, FiClock, FiAlertTriangle, FiCalendar } from "react-icons/fi";
import { GoProject } from "react-icons/go";
import api from "../axios";
import nodeApi from "../nodeApi";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState({
    projects_count: 0,
    tasks_count: 0,
    pending_tasks: 0,
    in_progress_tasks: 0,
    completed_tasks: 0,
    overdue_tasks: 0,
    tracked_seconds_today: 0,
    due_soon_tasks: 0,
  });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [statsResponse, reportResponse] = await Promise.all([
          api.get("/dashboard-stats", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          nodeApi.get("/api/reports/overview", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        setStats(statsResponse.data);
        setReport(reportResponse.data);
      } catch (error) {
        console.log("Error loading Stats", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [token]);

  const cards = [
    { label: "Projects", value: stats.projects_count, icon: <GoProject size={28} />, color: "bg-indigo-100 text-indigo-600" },
    { label: "Tasks", value: stats.tasks_count, icon: <FiClock size={28} />, color: "bg-green-100 text-green-600" },
    { label: "Completed", value: stats.completed_tasks, icon: <FiCheckCircle size={28} />, color: "bg-blue-100 text-blue-600" },
    { label: "Overdue", value: stats.overdue_tasks, icon: <FiAlertTriangle size={28} />, color: "bg-red-100 text-red-600" },
    { label: "Tracked today", value: `${Math.round((stats.tracked_seconds_today || 0) / 60)}m`, icon: <FiClock size={28} />, color: "bg-purple-100 text-purple-600" },
    { label: "Due soon", value: stats.due_soon_tasks || 0, icon: <FiClock size={28} />, color: "bg-yellow-100 text-yellow-600" },
    { label: "Epics", value: stats.epics_count || 0, icon: <GoProject size={28} />, color: "bg-violet-100 text-violet-600" },
    { label: "User stories", value: stats.stories_count || 0, icon: <FiCheckCircle size={28} />, color: "bg-teal-100 text-teal-600" },
    { label: "Bugs", value: stats.bugs_count || 0, icon: <FiAlertTriangle size={28} />, color: "bg-orange-100 text-orange-600" },
    { label: "Milestones", value: stats.milestones_count || 0, icon: <FiCalendar size={28} />, color: "bg-sky-100 text-sky-600" },
  ];

  return (
    <DashboardLayout>
      <h1 className="text-3xl font-bold text-gray-800 mb-8">
        Dashboard Overview
      </h1>

      {loading ? (
        <p className="text-grey-600">Loading dashboard data....</p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {cards.map((card) => (
              <div key={card.label} className="bg-white p-6 rounded-xl shadow hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex items-center gap-4">
                <div className={`p-4 rounded-full ${card.color}`}>
                  {card.icon}
                </div>
                <div>
                  <h2 className="text-sm font-medium text-gray-500">{card.label}</h2>
                  <p className="text-2xl font-bold text-gray-800">{card.value}</p>
                </div>
              </div>
            ))}
          </div>

          {report && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-xl shadow">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">Task Report</h2>
                <p className="text-gray-600 mb-2">Pending: {report.tasks.pending}</p>
                <p className="text-gray-600 mb-2">In progress: {report.tasks.in_progress}</p>
                <p className="text-gray-600 mb-2">Completed: {report.tasks.completed}</p>
                <p className="text-gray-800 font-medium mt-4">Completion rate: {report.tasks.completion_rate}%</p>
              </div>
              <div className="bg-white p-6 rounded-xl shadow">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">Project Report</h2>
                <p className="text-gray-600 mb-2">Active: {report.projects.active}</p>
                <p className="text-gray-600 mb-2">On hold: {report.projects.on_hold}</p>
                <p className="text-gray-600 mb-2">Completed: {report.projects.completed}</p>
                <p className="text-gray-800 font-medium mt-4">Total projects: {report.projects.total}</p>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
