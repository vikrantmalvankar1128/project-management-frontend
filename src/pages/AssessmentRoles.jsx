import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import ScreeningNav from "../components/ScreeningNav";
import api from "../axios";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import { apiErrorMessage, apiFieldErrors, hasErrors, validateRole } from "../validation";

const emptyForm = {
  name: "",
  department: "",
  description: "",
  status: "active",
};

export default function AssessmentRoles() {
  const { token } = useAuth();
  const authHeaders = { Authorization: `Bearer ${token}` };
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    try {
      const response = await api.get("/assessment-roles", {
        headers: authHeaders,
        params: { search: search || undefined },
      });
      setRoles(response.data);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load roles");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search, token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validateRole(form);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    try {
      if (editingId) {
        await api.put(`/assessment-roles/${editingId}`, form, { headers: authHeaders });
        toast.success("Role updated");
      } else {
        await api.post("/assessment-roles", form, { headers: authHeaders });
        toast.success("Role created");
      }
      setForm(emptyForm);
      setErrors({});
      setEditingId(null);
      load();
    } catch (error) {
      setErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Unable to save role"));
    }
  };

  const startEdit = (role) => {
    setEditingId(role.id);
    setForm({
      name: role.name,
      department: role.department || "",
      description: role.description || "",
      status: role.status,
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this role?")) return;
    try {
      await api.delete(`/assessment-roles/${id}`, { headers: authHeaders });
      toast.success("Role deleted");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to delete role");
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-semibold text-gray-800 mb-2">Assessment Roles</h1>
      <p className="text-sm text-gray-500 mb-4">Manage the job roles used by screening assessments and questionnaires.</p>
      <ScreeningNav />

      <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <h2 className="md:col-span-2 text-lg font-semibold">{editingId ? "Edit role" : "Add role"}</h2>
        <div>
          <input
            className="w-full rounded-md border p-2"
            placeholder="Role name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <FieldError message={errors.name} />
        </div>
        <div>
          <input
            className="w-full rounded-md border p-2"
            placeholder="Department"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
          />
          <FieldError message={errors.department} />
        </div>
        <div className="md:col-span-2">
          <textarea
            className="w-full rounded-md border p-2"
            placeholder="What this role screens for"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <FieldError message={errors.description} />
        </div>
        <select
          className="rounded-md border p-2"
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <div className="flex gap-2">
          <button type="submit" className="bg-indigo-600 text-white rounded-md px-4 py-2">
            {editingId ? "Update role" : "Create role"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
              }}
              className="border rounded-md px-4 py-2"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <input
        className="rounded-md border p-2 bg-white mb-4 w-full md:w-80"
        placeholder="Search roles"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading ? (
        <p>Loading roles.....</p>
      ) : roles.length === 0 ? (
        <p>No roles found</p>
      ) : (
        <div className="overflow-x-auto bg-white shadow-md rounded-lg">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Questionnaires</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Assessments</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {roles.map((role) => (
                <tr key={role.id}>
                  <td className="px-6 py-4">
                    <p className="font-medium">{role.name}</p>
                    <p className="text-xs text-gray-500">{role.description}</p>
                  </td>
                  <td className="px-6 py-4">{role.department || "-"}</td>
                  <td className="px-6 py-4 capitalize">{role.status}</td>
                  <td className="px-6 py-4">{role.questionnaires_count}</td>
                  <td className="px-6 py-4">{role.assessments_count}</td>
                  <td className="px-6 py-4 space-x-3">
                    <button onClick={() => startEdit(role)} className="text-indigo-600">Edit</button>
                    <button onClick={() => handleDelete(role.id)} className="text-red-600">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}
