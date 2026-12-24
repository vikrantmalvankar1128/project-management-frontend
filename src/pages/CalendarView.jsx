import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import api from "../axios";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import { apiErrorMessage, apiFieldErrors, hasErrors, validateTask } from "../validation";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toDateKey(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonthCells(year, month) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < firstDay; i += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
}

export default function CalendarView() {
  const { token } = useAuth();
  const todayKey = formatDateKey(new Date());
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    project_id: "",
    title: "",
    description: "",
    priority: "medium",
  });
  const [errors, setErrors] = useState({});

  const authHeaders = { Authorization: `Bearer ${token}` };

  const loadData = async () => {
    try {
      const [taskResponse, projectResponse] = await Promise.all([
        api.get("/tasks", { headers: authHeaders }),
        api.get("/projects", { headers: authHeaders }),
      ]);
      setTasks(taskResponse.data);
      setProjects(projectResponse.data);
    } catch (error) {
      console.error("Error loading calendar data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const tasksByDate = useMemo(() => {
    return tasks.reduce((groups, task) => {
      const key = toDateKey(task.due_date);
      if (!key) return groups;
      groups[key] = groups[key] || [];
      groups[key].push(task);
      return groups;
    }, {});
  }, [tasks]);

  const selectedTasks = tasksByDate[selectedDate] || [];
  const monthLabel = currentMonth.toLocaleString("default", {
    month: "long",
    year: "numeric",
  });
  const cells = getMonthCells(currentMonth.getFullYear(), currentMonth.getMonth());

  const changeMonth = (offset) => {
    const nextMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + offset, 1);
    setCurrentMonth(nextMonth);
    setSelectedDate(formatDateKey(nextMonth));
  };

  const openAddForm = (dateKey = selectedDate) => {
    setSelectedDate(dateKey);
    setShowForm(true);
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    const nextErrors = validateTask({
      ...form,
      due_date: selectedDate,
      issue_type: "task",
    });
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    setSaving(true);

    try {
      await api.post(
        "/tasks",
        {
          ...form,
          due_date: selectedDate,
        },
        { headers: authHeaders }
      );
      toast.success("Task added successfully");
      setForm({
        project_id: "",
        title: "",
        description: "",
        priority: "medium",
      });
      setErrors({});
      setShowForm(false);
      loadData();
    } catch (error) {
      setErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Failed to add task"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-3 sm:p-6 bg-gray-50 min-h-screen">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <h1 className="text-2xl font-semibold text-gray-800">Calendar</h1>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => changeMonth(-1)}
              className="px-3 py-2 bg-white border rounded hover:bg-gray-50"
            >
              Previous
            </button>
            <button
              onClick={() => {
                const now = new Date();
                setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                setSelectedDate(todayKey);
              }}
              className="px-3 py-2 bg-white border rounded hover:bg-gray-50"
            >
              Today
            </button>
            <button
              onClick={() => changeMonth(1)}
              className="px-3 py-2 bg-white border rounded hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-grey-600">Loading calendar.....</p>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 bg-white shadow-md rounded-lg p-3 sm:p-4">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">{monthLabel}</h2>
              <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="text-center text-[10px] sm:text-xs font-medium text-gray-500 uppercase truncate">
                    <span className="sm:hidden">{day.slice(0, 1)}</span>
                    <span className="hidden sm:inline">{day}</span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {cells.map((date, index) => {
                  if (!date) {
                    return <div key={`empty-${index}`} className="min-h-16 sm:min-h-24 rounded-md bg-gray-50" />;
                  }

                  const dateKey = formatDateKey(date);
                  const dayTasks = tasksByDate[dateKey] || [];
                  const isSelected = selectedDate === dateKey;
                  const isToday = todayKey === dateKey;

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      onClick={() => setSelectedDate(dateKey)}
                      onDoubleClick={() => openAddForm(dateKey)}
                      className={`min-h-16 sm:min-h-24 rounded-md border p-1 sm:p-2 text-left align-top ${
                        isSelected
                          ? "border-indigo-500 bg-indigo-50"
                          : "border-gray-200 bg-white hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`text-sm font-medium ${
                            isToday ? "text-indigo-600" : "text-gray-700"
                          }`}
                        >
                          {date.getDate()}
                        </span>
                        {dayTasks.length > 0 && (
                          <span className="text-[10px] bg-indigo-100 text-indigo-700 rounded-full px-1.5">
                            {dayTasks.length}
                          </span>
                        )}
                      </div>
                      <div className="hidden sm:block space-y-1">
                        {dayTasks.slice(0, 2).map((task) => (
                          <p
                            key={task.id}
                            className="truncate text-[11px] bg-indigo-100 text-indigo-700 rounded px-1"
                          >
                            {task.title}
                          </p>
                        ))}
                        {dayTasks.length > 2 && (
                          <p className="text-[11px] text-gray-500">+{dayTasks.length - 2} more</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white shadow-md rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-gray-800">Selected day</h2>
                  <p className="text-sm text-gray-500">{selectedDate}</p>
                </div>
                <button
                  onClick={() => openAddForm(selectedDate)}
                  className="px-3 py-2 bg-green-500 text-white text-sm rounded hover:bg-green-600"
                >
                  Add Task
                </button>
              </div>

              {selectedTasks.length === 0 ? (
                <p className="text-gray-500 text-sm">No tasks due on this day.</p>
              ) : (
                <div className="space-y-3">
                  {selectedTasks.map((task) => (
                    <div key={task.id} className="border rounded-md p-3">
                      <p className="font-medium text-gray-800">{task.title}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {task.project?.name} · {task.status} · {task.priority}
                      </p>
                      <Link
                        to={`/task/edit/${task.id}`}
                        className="inline-block mt-2 text-sm text-indigo-600"
                      >
                        Edit task
                      </Link>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs text-gray-400 mt-4">
                Double-click a day to add a task for that date.
              </p>
            </div>
          </div>
        )}

        {showForm && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-20">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                Add task for {selectedDate}
              </h2>
              <form noValidate className="space-y-4" onSubmit={handleCreateTask}>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Project</label>
                  <select
                    value={form.project_id}
                    onChange={(e) => setForm({ ...form, project_id: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
                  >
                    <option value="">Select project</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.project_id} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
                  />
                  <FieldError message={errors.title} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows="3"
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
                  />
                  <FieldError message={errors.description} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Due Date</label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
                  />
                  <FieldError message={errors.due_date} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 border rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    {saving ? "Saving..." : "Save Task"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
