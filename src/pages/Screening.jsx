import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import ScreeningNav from "../components/ScreeningNav";
import api from "../axios";
import nodeApi from "../nodeApi";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import { apiErrorMessage, apiFieldErrors, hasErrors, validateAssessment } from "../validation";

export default function Screening() {
  const { token } = useAuth();
  const authHeaders = { Authorization: `Bearer ${token}` };
  const [assessments, setAssessments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [questionnaires, setQuestionnaires] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState({
    title: "",
    assessment_role_id: "",
    questionnaire_id: "",
    description: "",
    duration_minutes: 20,
    pass_score: 70,
  });
  const [errors, setErrors] = useState({});

  const load = async () => {
    try {
      const [listResponse, overviewResponse, roleResponse, questionnaireResponse] = await Promise.all([
        api.get("/assessments", {
          headers: authHeaders,
          params: {
            search: search || undefined,
            status: status || undefined,
          },
        }),
        nodeApi.get("/api/assessments/overview", { headers: authHeaders }),
        api.get("/assessment-roles", { headers: authHeaders }),
        api.get("/questionnaires", { headers: authHeaders }),
      ]);
      setAssessments(listResponse.data);
      setOverview(overviewResponse.data);
      setRoles(roleResponse.data);
      setQuestionnaires(questionnaireResponse.data);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load screening modules");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search, status, token]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const nextErrors = validateAssessment(form);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    try {
      const response = await api.post(
        "/assessments",
        {
          ...form,
          assessment_role_id: form.assessment_role_id || null,
          questionnaire_id: form.questionnaire_id || null,
        },
        { headers: authHeaders }
      );
      toast.success("Assessment created");
      setForm({
        title: "",
        assessment_role_id: "",
        questionnaire_id: "",
        description: "",
        duration_minutes: 20,
        pass_score: 70,
      });
      window.location.href = `/screening/${response.data.id}`;
    } catch (error) {
      setErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Unable to create assessment"));
    }
  };

  const cards = [
    { label: "Assessments", value: overview?.assessments?.total || 0 },
    { label: "Roles", value: overview?.roles?.total || 0 },
    { label: "Questionnaires", value: overview?.questionnaires?.total || 0 },
    { label: "Published", value: overview?.assessments?.published || 0 },
    { label: "Candidates", value: overview?.candidates?.total || 0 },
    { label: "Technical round", value: overview?.candidates?.technical_round || 0 },
    { label: "Not selected", value: overview?.candidates?.not_selected || 0 },
    { label: "Average score", value: `${overview?.candidates?.average_percentage || 0}%` },
  ];

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">Recruitment Screening</h1>
          <p className="text-sm text-gray-500 mt-1">
            Create technical assessments, invite candidates, and shortlist who moves to the technical round.
          </p>
        </div>
      </div>

      <ScreeningNav />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {cards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl shadow p-5">
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className="text-2xl font-bold text-gray-800">{card.value}</p>
          </div>
        ))}
      </div>

      <form noValidate onSubmit={handleCreate} className="bg-white rounded-xl shadow p-6 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <h2 className="md:col-span-2 text-lg font-semibold text-gray-800">Create screening module</h2>
        <div>
          <input
            className="w-full rounded-md border p-2"
            placeholder="Assessment title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <FieldError message={errors.title} />
        </div>
        <div>
          <select
            className="w-full rounded-md border p-2"
            value={form.assessment_role_id}
            onChange={(e) => setForm({ ...form, assessment_role_id: e.target.value })}
          >
            <option value="">Select role</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>{role.name}</option>
            ))}
          </select>
          <FieldError message={errors.assessment_role_id} />
        </div>
        <select
          className="md:col-span-2 rounded-md border p-2"
          value={form.questionnaire_id}
          onChange={(e) => setForm({ ...form, questionnaire_id: e.target.value })}
        >
          <option value="">Attach questionnaire (optional)</option>
          {questionnaires.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title} {item.role?.name ? `(${item.role.name})` : ""}
            </option>
          ))}
        </select>
        <div className="md:col-span-2">
          <textarea
            className="w-full rounded-md border p-2"
            placeholder="What this screen covers"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <FieldError message={errors.description} />
        </div>
        <div>
          <input
            type="number"
            min="5"
            max="180"
            className="w-full rounded-md border p-2"
            value={form.duration_minutes}
            onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
          />
          <FieldError message={errors.duration_minutes} />
        </div>
        <div>
          <input
            type="number"
            min="1"
            max="100"
            className="w-full rounded-md border p-2"
            value={form.pass_score}
            onChange={(e) => setForm({ ...form, pass_score: e.target.value })}
          />
          <FieldError message={errors.pass_score} />
        </div>
        <button type="submit" className="md:col-span-2 bg-indigo-600 text-white rounded-md py-2 hover:bg-indigo-700">
          Create assessment
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <input
          className="rounded-md border p-2 bg-white"
          placeholder="Search assessments"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="rounded-md border p-2 bg-white" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {loading ? (
        <p className="text-gray-600">Loading screening modules.....</p>
      ) : assessments.length === 0 ? (
        <p className="text-gray-600">No assessments found</p>
      ) : (
        <div className="overflow-x-auto bg-white shadow-md rounded-lg">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Questionnaire</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Pass score</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Questions</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Candidates</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {assessments.map((assessment) => (
                <tr key={assessment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{assessment.title}</td>
                  <td className="px-6 py-4">{assessment.role_record?.name || assessment.role}</td>
                  <td className="px-6 py-4">{assessment.questionnaire?.title || "-"}</td>
                  <td className="px-6 py-4 capitalize">{assessment.status}</td>
                  <td className="px-6 py-4">{assessment.pass_score}%</td>
                  <td className="px-6 py-4">{assessment.questions_count}</td>
                  <td className="px-6 py-4">{assessment.candidates_count}</td>
                  <td className="px-6 py-4">
                    <Link to={`/screening/${assessment.id}`} className="text-indigo-600 hover:underline">
                      Open
                    </Link>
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
