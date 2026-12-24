import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import api from "../axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";

export default function Tasks() {
  const {token} = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [issueType, setIssueType] = useState("");

  const fetchTasks = async () => {
      try {
          const response = await api.get('/tasks', {
              headers : {
                  Authorization : `Bearer ${token}`
              },
              params: {
                  search: search || undefined,
                  status: status || undefined,
                  priority: priority || undefined,
                  issue_type: issueType || undefined,
              }
          });
          setTasks(response.data);
      } catch (error) {
          console.error("Error fetching tasks:", error);
      } finally{
          setLoading(false);
      }
  };

  useEffect(() => {
      fetchTasks(); 
  }, [search, status, priority, issueType]);

  const handleExportJiraExcel = async () => {
      try {
          const response = await api.get("/jira/export", {
              headers: { Authorization: `Bearer ${token}` },
              responseType: "blob",
          });
          const blob = new Blob([response.data], {
              type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          });
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = "jira-tasks.xlsx";
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.URL.revokeObjectURL(url);
          toast.success("Jira tasks exported to Excel");
      } catch (error) {
          let message = "Unable to export Jira tasks";
          const data = error.response?.data;
          if (data instanceof Blob) {
              try {
                  const parsed = JSON.parse(await data.text());
                  message = parsed.message || message;
              } catch {
                  // Keep the fallback message when the error body is not JSON.
              }
          } else if (data?.message) {
              message = data.message;
          }
          toast.error(message);
      }
  };

  const handlePushToJira = async (id) => {
      try {
          const response = await api.post(`/tasks/${id}/jira/push`, {}, {
              headers: { Authorization: `Bearer ${token}` },
          });
          toast.success(`${response.data.message}: ${response.data.task.jira_issue_key}`);
          fetchTasks();
      } catch (error) {
          toast.error(error.response?.data?.message || "Unable to push task to Jira");
      }
  };

  const handleStartTimer = async (id) => {
      try {
          await api.post(`/tasks/${id}/timer/start`, {}, {
              headers:{
                  Authorization : `Bearer ${token}`,
              }
          });
          toast.success("Timer started");
      } catch (error) {
          toast.error("Unable to start timer");
      }
  }

  const handleDelete = async (id) => {
      const confirmDelete = window.confirm("Are you sure to delete this task?");

      if(!confirmDelete) return;

      try {
          await api.delete(`/tasks/${id}`, {
              headers:{
                  Authorization : `Bearer ${token}`,
              }
          });

          setTasks(tasks.filter((task) => task.id !== id));
          toast.success("Task delete successfully");
      } catch (error) {
          console.error("Error deleting task:", error);
          toast.error("Something went wrong!!");
      }
  }

  return (
    <DashboardLayout>
      <div className="p-6 bg-gray-50 min-h-screen">

        <div className="flex flex-col gap-3 mb-6 md:flex-row md:items-center md:justify-between">
          <h1 className="text-2xl font-semibold text-gray-800">Tasks</h1>
          <div className="flex flex-wrap gap-2">
            <Link to="/jira" className="px-4 py-2 bg-gray-800 text-white text-sm rounded hover:bg-gray-900 transition">Jira</Link>
            <button
              onClick={handleExportJiraExcel}
              className="px-4 py-2 bg-emerald-700 text-white text-sm rounded hover:bg-emerald-800 transition"
            >
              Export Jira Excel
            </button>
            <Link to="/calendar" className="px-4 py-2 bg-indigo-500 text-white text-sm rounded hover:bg-indigo-600 transition">Calendar</Link>
            <Link to="/task/import" className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition">Import CSV</Link>
            <Link to="/task/add" className="px-4 py-2 bg-green-500 text-white text-sm rounded hover:bg-green-600 transition">Add New</Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks"
            className="rounded-md border-gray-300 shadow-sm p-2 bg-white"
          />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-md border-gray-300 shadow-sm p-2 bg-white">
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="rounded-md border-gray-300 shadow-sm p-2 bg-white">
            <option value="">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <select value={issueType} onChange={(e) => setIssueType(e.target.value)} className="rounded-md border-gray-300 shadow-sm p-2 bg-white">
            <option value="">All issue types</option>
            <option value="epic">Epic</option>
            <option value="story">User story</option>
            <option value="bug">Bug</option>
            <option value="task">Task</option>
            <option value="subtask">Subtask</option>
          </select>
        </div>

      {loading ? (
          <p className="text-grey-600">Loading Tasks.....</p>
      ): tasks.length === 0 ? (
          <p className="text-grey-600">No Tasks Found</p>
      ): (
        <div className="overflow-x-auto bg-white shadow-md rounded-lg">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">S.No</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Key</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Project</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Summary</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Epic</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Milestone</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Jira</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200">
              {tasks.map((task) => (
              <tr key={task.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">{task.id}</td>
                <td className="px-6 py-4 whitespace-nowrap">{task.issue_key || task.jira_issue_key || "-"}</td>
                <td className="px-6 py-4 whitespace-nowrap capitalize">{task.issue_type === "story" ? "User story" : task.issue_type || "task"}</td>
                <td className="px-6 py-4 whitespace-nowrap">{task.project?.name}</td>
                <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{task.title}</td>
                <td className="px-6 py-4 whitespace-nowrap">{task.epic?.title || "-"}</td>
                <td className="px-6 py-4 whitespace-nowrap">{task.milestone?.name || "-"}</td>
                <td className="px-6 py-4 whitespace-wrap text-gray-700">{task.description}</td>
                <td className="px-6 py-4 whitespace-nowrap text-gray-700">{task.priority}</td>
                <td className="px-6 py-4 whitespace-nowrap text-gray-700">{task.due_date}</td>
                <td className="px-6 py-4 whitespace-nowrap text-gray-700">{task.status}</td>
                <td className="px-6 py-4 whitespace-nowrap text-gray-700">{task.jira_issue_key || "-"}</td>
                <td className="px-6 py-4 whitespace-nowrap flex gap-2">
                  <button onClick={() => handlePushToJira(task.id)} className="px-3 py-1 bg-gray-800 text-white text-sm rounded hover:bg-gray-900 transition">Jira</button>
                  <button onClick={() => handleStartTimer(task.id)} className="px-3 py-1 bg-indigo-500 text-white text-sm rounded hover:bg-indigo-600 transition">Track</button>
                  <Link to={`/task/edit/${task.id}`} className="px-3 py-1 bg-yellow-400 text-white text-sm rounded hover:bg-yellow-500 transition">Edit</Link>
                  <button onClick={() =>handleDelete(task.id)} className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition">Delete</button>
                </td>
              </tr>
              ))}
            </tbody>
          </table>
        </div>        
      )}
      </div>
    </DashboardLayout>
  );
}
