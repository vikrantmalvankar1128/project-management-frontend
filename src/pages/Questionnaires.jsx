import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import ScreeningNav from "../components/ScreeningNav";
import api from "../axios";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import { apiErrorMessage, apiFieldErrors, hasErrors, validateQuestionnaire } from "../validation";

export default function Questionnaires() {
  const { token } = useAuth();
  const authHeaders = { Authorization: `Bearer ${token}` };
  const [questionnaires, setQuestionnaires] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    title: "",
    assessment_role_id: "",
    description: "",
  });
  const [errors, setErrors] = useState({});

  const load = async () => {
    try {
      const [questionnaireResponse, roleResponse] = await Promise.all([
        api.get("/questionnaires", {
          headers: authHeaders,
          params: { search: search || undefined },
        }),
        api.get("/assessment-roles", { headers: authHeaders }),
      ]);
      setQuestionnaires(questionnaireResponse.data);
      setRoles(roleResponse.data);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load questionnaires");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search, token]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const nextErrors = validateQuestionnaire(form);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    try {
      const response = await api.post(
        "/questionnaires",
        {
          ...form,
          assessment_role_id: form.assessment_role_id || null,
        },
        { headers: authHeaders }
      );
      toast.success("Questionnaire created");
      window.location.href = `/screening/questionnaires/${response.data.id}`;
    } catch (error) {
      setErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Unable to create questionnaire"));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this questionnaire?")) return;
    try {
      await api.delete(`/questionnaires/${id}`, { headers: authHeaders });
      toast.success("Questionnaire deleted");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to delete questionnaire");
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-semibold text-gray-800 mb-2">Questionnaires</h1>
      <p className="text-sm text-gray-500 mb-4">Build reusable question sets and attach them to screening assessments.</p>
      <ScreeningNav />

      <form noValidate onSubmit={handleCreate} className="bg-white rounded-xl shadow p-6 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <h2 className="md:col-span-2 text-lg font-semibold">Create questionnaire</h2>
        <div>
          <input
            className="w-full rounded-md border p-2"
            placeholder="Questionnaire title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <FieldError message={errors.title} />
        </div>
        <select
          className="rounded-md border p-2"
          value={form.assessment_role_id}
          onChange={(e) => setForm({ ...form, assessment_role_id: e.target.value })}
        >
          <option value="">Select role</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>{role.name}</option>
          ))}
        </select>
        <div className="md:col-span-2">
          <textarea
            className="w-full rounded-md border p-2"
            placeholder="What this questionnaire covers"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <FieldError message={errors.description} />
        </div>
        <button type="submit" className="md:col-span-2 bg-indigo-600 text-white rounded-md py-2">
          Create questionnaire
        </button>
      </form>

      <input
        className="rounded-md border p-2 bg-white mb-4 w-full md:w-80"
        placeholder="Search questionnaires"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading ? (
        <p>Loading questionnaires.....</p>
      ) : questionnaires.length === 0 ? (
        <p>No questionnaires found</p>
      ) : (
        <div className="overflow-x-auto bg-white shadow-md rounded-lg">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Questions</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Assessments</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {questionnaires.map((item) => (
                <tr key={item.id}>
                  <td className="px-6 py-4 font-medium">{item.title}</td>
                  <td className="px-6 py-4">{item.role?.name || "-"}</td>
                  <td className="px-6 py-4 capitalize">{item.status}</td>
                  <td className="px-6 py-4">{item.questions_count}</td>
                  <td className="px-6 py-4">{item.assessments_count}</td>
                  <td className="px-6 py-4 space-x-3">
                    <Link to={`/screening/questionnaires/${item.id}`} className="text-indigo-600">Manage</Link>
                    <button onClick={() => handleDelete(item.id)} className="text-red-600">Delete</button>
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
