import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import api from "../axios";
import nodeApi from "../nodeApi";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import { apiErrorMessage, apiFieldErrors, hasErrors, validateTimeEntry } from "../validation";

function formatDuration(seconds) {
  const total = Number(seconds || 0);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remaining = total % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${remaining}s`;
  return `${remaining}s`;
}

export default function Tracker() {
  const { token } = useAuth();
  const authHeaders = { Authorization: `Bearer ${token}` };
  const [tracker, setTracker] = useState({ running: null, entries: [], summary: {} });
  const [deadlineTracker, setDeadlineTracker] = useState({ due_soon: [], overdue: [], projects: [], time: {} });
  const [tasks, setTasks] = useState([]);
  const [taskId, setTaskId] = useState("");
  const [minutes, setMinutes] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [elapsed, setElapsed] = useState(0);

  const loadData = async () => {
    try {
      const [trackerResponse, deadlineResponse, tasksResponse] = await Promise.all([
        api.get("/tracker", { headers: authHeaders }),
        nodeApi.get("/api/tracker", { headers: authHeaders }),
        api.get("/tasks", { headers: authHeaders }),
      ]);
      setTracker(trackerResponse.data);
      setDeadlineTracker(deadlineResponse.data);
      setTasks(tasksResponse.data);
    } catch (error) {
      console.error("Error loading tracker", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  useEffect(() => {
    if (!tracker.running?.started_at) {
      setElapsed(0);
      return undefined;
    }

    const tick = () => {
      const started = new Date(tracker.running.started_at).getTime();
      setElapsed(Math.max(0, Math.floor((Date.now() - started) / 1000)));
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [tracker.running]);

  const startTimer = async (id) => {
    try {
      await api.post(`/tasks/${id}/timer/start`, {}, { headers: authHeaders });
      toast.success("Timer started");
      loadData();
    } catch (error) {
      toast.error("Unable to start timer");
    }
  };

  const stopTimer = async (id) => {
    try {
      await api.post(`/tasks/${id}/timer/stop`, {}, { headers: authHeaders });
      toast.success("Timer stopped");
      loadData();
    } catch (error) {
      toast.error("Unable to stop timer");
    }
  };

  const logTime = async (e) => {
    e.preventDefault();
    const nextErrors = validateTimeEntry({
      task_id: taskId,
      duration_minutes: minutes,
      note,
    });
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    try {
      await api.post("/tracker/entries", {
        task_id: taskId,
        duration_minutes: Number(minutes),
        note,
      }, { headers: authHeaders });
      setMinutes("");
      setNote("");
      setErrors({});
      toast.success("Time logged");
      loadData();
    } catch (error) {
      setErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Unable to log time"));
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 bg-gray-50 min-h-screen space-y-6">
        <h1 className="text-2xl font-semibold text-gray-800">Tracker</h1>

        {loading ? (
          <p className="text-grey-600">Loading tracker.....</p>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-lg shadow">
                <p className="text-sm text-gray-500">Today</p>
                <p className="text-xl font-semibold">{formatDuration(tracker.summary?.today_seconds)}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow">
                <p className="text-sm text-gray-500">This week</p>
                <p className="text-xl font-semibold">{formatDuration(tracker.summary?.week_seconds)}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow">
                <p className="text-sm text-gray-500">Due soon</p>
                <p className="text-xl font-semibold">{deadlineTracker.due_soon?.length || 0}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow">
                <p className="text-sm text-gray-500">Overdue</p>
                <p className="text-xl font-semibold">{deadlineTracker.overdue?.length || 0}</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">Running timer</h2>
              {tracker.running ? (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-800">{tracker.running.task?.title}</p>
                    <p className="text-sm text-gray-500">{tracker.running.task?.project?.name}</p>
                    <p className="text-2xl font-bold text-indigo-600 mt-2">{formatDuration(elapsed)}</p>
                  </div>
                  <button
                    onClick={() => stopTimer(tracker.running.task_id)}
                    className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                  >
                    Stop
                  </button>
                </div>
              ) : (
                <p className="text-gray-500">No timer is running.</p>
              )}
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">Start timer</h2>
              <div className="space-y-3">
                {tasks.filter((task) => task.status !== "completed").map((task) => (
                  <div key={task.id} className="flex items-center justify-between border rounded-md p-3">
                    <div>
                      <p className="font-medium text-gray-800">{task.title}</p>
                      <p className="text-sm text-gray-500">{task.project?.name} · {task.status}</p>
                    </div>
                    <button
                      onClick={() => startTimer(task.id)}
                      className="px-3 py-1 bg-indigo-500 text-white text-sm rounded hover:bg-indigo-600"
                    >
                      Start
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">Log time manually</h2>
              <form noValidate onSubmit={logTime} className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <select
                    value={taskId}
                    onChange={(e) => setTaskId(e.target.value)}
                    className="w-full rounded-md border-gray-300 shadow-sm p-2"
                  >
                    <option value="">Select task</option>
                    {tasks.map((task) => (
                      <option key={task.id} value={task.id}>{task.title}</option>
                    ))}
                  </select>
                  <FieldError message={errors.task_id} />
                </div>
                <div>
                  <input
                    type="number"
                    min="1"
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    placeholder="Minutes"
                    className="w-full rounded-md border-gray-300 shadow-sm p-2"
                  />
                  <FieldError message={errors.duration_minutes} />
                </div>
                <div>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Note"
                    className="w-full rounded-md border-gray-300 shadow-sm p-2"
                  />
                  <FieldError message={errors.note} />
                </div>
                <button type="submit" className="bg-blue-600 text-white rounded-md px-4 py-2 hover:bg-blue-700">
                  Log Time
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-lg font-semibold mb-4">Due soon</h2>
                {deadlineTracker.due_soon?.length ? deadlineTracker.due_soon.map((task) => (
                  <p key={task.id} className="text-gray-700 mb-2">{task.title} · {task.due_date}</p>
                )) : <p className="text-gray-500">No tasks due soon</p>}
              </div>
              <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-lg font-semibold mb-4">Overdue</h2>
                {deadlineTracker.overdue?.length ? deadlineTracker.overdue.map((task) => (
                  <p key={task.id} className="text-gray-700 mb-2">{task.title} · {task.due_date}</p>
                )) : <p className="text-gray-500">No overdue tasks</p>}
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">Project progress</h2>
              <div className="space-y-3">
                {deadlineTracker.projects?.map((project) => (
                  <div key={project.id}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{project.name}</span>
                      <span>{project.progress_percent}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${project.progress_percent}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white shadow-md rounded-lg overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Task</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Duration</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Note</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Started</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {tracker.entries?.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-6 py-4">{entry.task?.title}</td>
                      <td className="px-6 py-4">{entry.is_running ? "Running" : formatDuration(entry.duration_seconds)}</td>
                      <td className="px-6 py-4">{entry.note}</td>
                      <td className="px-6 py-4">{new Date(entry.started_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
