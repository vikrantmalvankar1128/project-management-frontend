import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import api from "../axios";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import {
  apiErrorMessage,
  apiFieldErrors,
  hasErrors,
  normalizeJiraSiteUrl,
  validateJiraConnect,
} from "../validation";

export default function Jira() {
  const { token } = useAuth();
  const authHeaders = { Authorization: `Bearer ${token}` };
  const [status, setStatus] = useState(null);
  const [projects, setProjects] = useState([]);
  const [issues, setIssues] = useState([]);
  const [selectedKey, setSelectedKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    site_url: "",
    email: "",
    api_token: "",
  });
  const [errors, setErrors] = useState({});
  const [defaultProjectKey, setDefaultProjectKey] = useState("");

  const loadStatus = async () => {
    const response = await api.get("/jira/status", { headers: authHeaders });
    setStatus(response.data);
    setDefaultProjectKey(response.data.connection?.default_project_key || "");
    return response.data;
  };

  const loadProjects = async () => {
    const response = await api.get("/jira/projects", { headers: authHeaders });
    setProjects(response.data);
  };

  useEffect(() => {
    const load = async () => {
      try {
        const current = await loadStatus();
        if (current.connected) {
          await loadProjects();
        }
      } catch (error) {
        toast.error(error.response?.data?.message || "Unable to load Jira");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [token]);

  const handleConnect = async (e) => {
    e.preventDefault();
    const nextErrors = validateJiraConnect(form);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    setBusy(true);

    try {
      const response = await api.post(
        "/jira/connect",
        { ...form, site_url: normalizeJiraSiteUrl(form.site_url) },
        { headers: authHeaders }
      );
      toast.success(response.data.message);
      setForm({ site_url: "", email: "", api_token: "" });
      setErrors({});
      await loadStatus();
      await loadProjects();
    } catch (error) {
      setErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Unable to connect Jira"));
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setBusy(true);
    try {
      const response = await api.delete("/jira/disconnect", { headers: authHeaders });
      toast.success(response.data.message);
      setProjects([]);
      setIssues([]);
      setSelectedKey("");
      await loadStatus();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to disconnect Jira");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const response = await api.put(
        "/jira/settings",
        { default_project_key: defaultProjectKey },
        { headers: authHeaders }
      );
      toast.success(response.data.message);
      await loadStatus();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save Jira settings");
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (projectKey) => {
    setBusy(true);
    try {
      const response = await api.post(
        "/jira/import",
        { project_key: projectKey },
        { headers: authHeaders }
      );
      toast.success(`${response.data.message}: ${response.data.imported} new, ${response.data.updated} updated`);
      await loadStatus();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to import Jira project");
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async () => {
    setBusy(true);
    try {
      const response = await api.post("/jira/sync", {}, { headers: authHeaders });
      toast.success(`${response.data.message}: ${response.data.imported} new, ${response.data.updated} updated`);
      await loadStatus();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to sync Jira");
    } finally {
      setBusy(false);
    }
  };

  const downloadExcel = async (projectKey = "") => {
    setBusy(true);
    try {
      const response = await api.get("/jira/export", {
        headers: authHeaders,
        params: projectKey ? { project_key: projectKey } : undefined,
        responseType: "blob",
      });
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = projectKey
        ? `jira-tasks-${projectKey}.xlsx`
        : "jira-tasks.xlsx";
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
    } finally {
      setBusy(false);
    }
  };

  const previewIssues = async (projectKey) => {
    setSelectedKey(projectKey);
    setBusy(true);
    try {
      const response = await api.get(`/jira/projects/${projectKey}/issues`, { headers: authHeaders });
      setIssues(response.data);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load Jira issues");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 bg-gray-50 min-h-screen space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">Jira Software</h1>
            <p className="text-sm text-gray-500">
              Connect a Jira Cloud site, import projects, and push local tasks back to Jira.
            </p>
          </div>
          {status?.connected && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => downloadExcel(selectedKey)}
                disabled={busy}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                {busy ? "Working..." : "Export Excel"}
              </button>
              <button
                onClick={handleSync}
                disabled={busy}
                className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
              >
                {busy ? "Working..." : "Sync linked projects"}
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <p className="text-gray-600">Loading Jira...</p>
        ) : !status?.connected ? (
          <div className="bg-white shadow-md rounded-lg p-6 max-w-2xl">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Connect Jira Cloud</h2>
            <p className="text-sm text-gray-500 mb-4">
              Use your Atlassian account email and an API token from{" "}
              <a
                href="https://id.atlassian.com/manage-profile/security/api-tokens"
                target="_blank"
                rel="noreferrer"
                className="text-indigo-600"
              >
                Atlassian account settings
              </a>
              . The token is stored encrypted and is never shown again.
            </p>
            <form noValidate className="space-y-4" onSubmit={handleConnect}>
              <div>
                <label className="block text-sm font-medium text-gray-700">Jira site URL</label>
                <input
                  type="text"
                  value={form.site_url}
                  onChange={(e) => setForm({ ...form, site_url: e.target.value })}
                  placeholder="https://your-domain.atlassian.net"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
                />
                <FieldError message={errors.site_url} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Atlassian email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
                />
                <FieldError message={errors.email} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">API token</label>
                <input
                  type="password"
                  value={form.api_token}
                  onChange={(e) => setForm({ ...form, api_token: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
                />
                <FieldError message={errors.api_token} />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700"
              >
                {busy ? "Connecting..." : "Connect"}
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className="bg-white shadow-md rounded-lg p-6">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-gray-800">Connected</h2>
                  <p className="text-sm text-gray-600 mt-1">{status.connection.display_name}</p>
                  <p className="text-sm text-gray-500">{status.connection.email}</p>
                  <a
                    href={status.connection.site_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-indigo-600"
                  >
                    {status.connection.site_url}
                  </a>
                  <p className="text-xs text-gray-400 mt-2">
                    {status.linked_projects.length} linked projects · {status.linked_tasks} linked issues
                    {status.connection.last_synced_at
                      ? ` · last sync ${new Date(status.connection.last_synced_at).toLocaleString()}`
                      : ""}
                  </p>
                </div>
                <button
                  onClick={handleDisconnect}
                  disabled={busy}
                  className="px-4 py-2 border rounded text-red-600"
                >
                  Disconnect
                </button>
              </div>

              <form className="mt-6 flex flex-col md:flex-row gap-3" onSubmit={handleSaveSettings}>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700">Default Jira project for new local tasks</label>
                  <select
                    value={defaultProjectKey}
                    onChange={(e) => setDefaultProjectKey(e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
                  >
                    <option value="">None</option>
                    {projects.map((project) => (
                      <option key={project.key} value={project.key}>
                        {project.key} · {project.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="self-end px-4 py-2 bg-gray-800 text-white rounded"
                >
                  Save
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="bg-white shadow-md rounded-lg p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">Jira projects</h2>
                {projects.length === 0 ? (
                  <p className="text-sm text-gray-500">No Jira projects were returned for this account.</p>
                ) : (
                  <div className="space-y-3">
                    {projects.map((project) => (
                      <div key={project.key} className="border rounded-md p-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-gray-800">{project.name}</p>
                          <p className="text-xs text-gray-500">{project.key} · {project.projectTypeKey}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => previewIssues(project.key)}
                            className="px-3 py-1 text-sm border rounded"
                          >
                            Issues
                          </button>
                          <button
                            onClick={() => handleImport(project.key)}
                            disabled={busy}
                            className="px-3 py-1 text-sm bg-green-500 text-white rounded"
                          >
                            Import
                          </button>
                          <button
                            onClick={() => downloadExcel(project.key)}
                            disabled={busy}
                            className="px-3 py-1 text-sm bg-emerald-700 text-white rounded"
                          >
                            Excel
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white shadow-md rounded-lg p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">
                  {selectedKey ? `${selectedKey} issues` : "Issue preview"}
                </h2>
                {issues.length === 0 ? (
                  <p className="text-sm text-gray-500">Select a project to preview its issues.</p>
                ) : (
                  <div className="space-y-3 max-h-[28rem] overflow-auto">
                    {issues.map((issue) => (
                      <div key={issue.key} className="border rounded-md p-3">
                        <p className="font-medium text-gray-800">{issue.key} · {issue.summary}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {issue.issue_type} · {issue.status} · {issue.priority}
                          {issue.due_date ? ` · due ${issue.due_date}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {status.linked_projects.length > 0 && (
              <div className="bg-white shadow-md rounded-lg p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">Linked local projects</h2>
                <div className="space-y-2">
                  {status.linked_projects.map((project) => (
                    <div key={project.id} className="flex items-center justify-between border rounded-md p-3">
                      <p className="text-gray-800">{project.name} · {project.jira_project_key}</p>
                      <Link to={`/project-details/${project.id}`} className="text-sm text-indigo-600">
                        Open
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
