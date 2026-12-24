import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import api from "../axios";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import { apiErrorMessage, csvFile } from "../validation";

export default function ImportTasks() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const authHeaders = { Authorization: `Bearer ${token}` };

  const downloadTemplate = async () => {
    try {
      const response = await api.get("/tasks/import/template", {
        headers: authHeaders,
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: "text/csv" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "task-import-template.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error("Unable to download the CSV template");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextError = csvFile(file);
    setFileError(nextError);
    if (nextError) {
      toast.error(nextError);
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    setLoading(true);

    try {
      const response = await api.post("/tasks/import", formData, {
        headers: authHeaders,
      });
      setResult(response.data);
      toast.success(`Imported ${response.data.imported} tasks, updated ${response.data.updated}`);
    } catch (error) {
      toast.error(apiErrorMessage(error, "Unable to import tasks"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 bg-gray-50 min-h-screen">
        <div className="bg-white shadow-md rounded-lg p-6 max-w-3xl">
          <div className="flex flex-col gap-3 mb-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-800">Import tasks</h1>
              <p className="text-sm text-gray-500 mt-1">
                Upload a CSV file to create or update epics, user stories, bugs, tasks, and milestones.
              </p>
            </div>
            <Link to="/tasks" className="px-4 py-2 bg-gray-800 text-white text-sm rounded hover:bg-gray-900">
              Back to tasks
            </Link>
          </div>

          <div className="mb-6 rounded-md bg-gray-50 p-4 text-sm text-gray-700">
            <p className="font-medium mb-2">CSV columns</p>
            <p>project, project_key, title, description, issue_type, status, priority, due_date, story_points, epic, parent, milestone, issue_key</p>
            <p className="mt-2">Issue type can be epic, story, user story, bug, task, or subtask. Existing tasks are updated when the issue key or project title matches.</p>
          </div>

          <form noValidate onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">CSV file</label>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setFileError("");
                }}
                className="block w-full rounded-md border-gray-300 shadow-sm p-2 bg-white"
              />
              <FieldError message={fileError} />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadTemplate}
                className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
              >
                Download template
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                {loading ? "Importing..." : "Import CSV"}
              </button>
            </div>
          </form>

          {result && (
            <div className="mt-6 border rounded-md p-4">
              <p className="font-medium text-gray-800">
                Imported {result.imported} · Updated {result.updated} · Skipped {result.skipped}
              </p>
              {result.errors?.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm text-red-600">
                  {result.errors.map((error, index) => (
                    <li key={`${error.row}-${index}`}>Row {error.row}: {error.message}</li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                onClick={() => navigate("/tasks")}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                View tasks
              </button>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
