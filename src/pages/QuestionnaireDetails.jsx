import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import ScreeningNav from "../components/ScreeningNav";
import api from "../axios";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import {
  apiErrorMessage,
  apiFieldErrors,
  hasErrors,
  validateQuestion,
  validateQuestionnaire,
} from "../validation";

const emptyQuestion = {
  prompt: "",
  type: "multiple_choice",
  optionA: "",
  optionB: "",
  optionC: "",
  optionD: "",
  correct_option: "A",
  points: 2,
};

export default function QuestionnaireDetails() {
  const { id } = useParams();
  const { token } = useAuth();
  const authHeaders = { Authorization: `Bearer ${token}` };
  const [questionnaire, setQuestionnaire] = useState(null);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [questionForm, setQuestionForm] = useState(emptyQuestion);
  const [meta, setMeta] = useState({ title: "", description: "", assessment_role_id: "", status: "draft" });
  const [metaErrors, setMetaErrors] = useState({});
  const [questionErrors, setQuestionErrors] = useState({});

  const load = async () => {
    try {
      const [questionnaireResponse, roleResponse] = await Promise.all([
        api.get(`/questionnaires/${id}`, { headers: authHeaders }),
        api.get("/assessment-roles", { headers: authHeaders }),
      ]);
      setQuestionnaire(questionnaireResponse.data);
      setRoles(roleResponse.data);
      setMeta({
        title: questionnaireResponse.data.title,
        description: questionnaireResponse.data.description || "",
        assessment_role_id: questionnaireResponse.data.assessment_role_id || "",
        status: questionnaireResponse.data.status,
      });
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load questionnaire");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id, token]);

  const saveMeta = async (e) => {
    e.preventDefault();
    const nextErrors = validateQuestionnaire(meta);
    setMetaErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    try {
      await api.put(
        `/questionnaires/${id}`,
        {
          ...meta,
          assessment_role_id: meta.assessment_role_id || null,
        },
        { headers: authHeaders }
      );
      toast.success("Questionnaire updated");
      load();
    } catch (error) {
      setMetaErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Unable to update questionnaire"));
    }
  };

  const addQuestion = async (e) => {
    e.preventDefault();
    const nextErrors = validateQuestion(questionForm);
    setQuestionErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    const payload = {
      prompt: questionForm.prompt,
      type: questionForm.type,
      correct_option: questionForm.correct_option,
      points: Number(questionForm.points),
    };

    if (questionForm.type === "multiple_choice") {
      payload.options = [
        { key: "A", text: questionForm.optionA },
        { key: "B", text: questionForm.optionB },
        { key: "C", text: questionForm.optionC },
        { key: "D", text: questionForm.optionD },
      ].filter((option) => option.text.trim() !== "");
    }

    try {
      await api.post(`/questionnaires/${id}/questions`, payload, { headers: authHeaders });
      toast.success("Question added");
      setQuestionForm(emptyQuestion);
      setQuestionErrors({});
      load();
    } catch (error) {
      setQuestionErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Unable to add question"));
    }
  };

  const deleteQuestion = async (questionId) => {
    try {
      await api.delete(`/questionnaire-questions/${questionId}`, { headers: authHeaders });
      toast.success("Question deleted");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to delete question");
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <p>Loading questionnaire.....</p>
      </DashboardLayout>
    );
  }

  if (!questionnaire) {
    return (
      <DashboardLayout>
        <p>Questionnaire not found</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Link to="/screening/questionnaires" className="text-sm text-indigo-600">Back to questionnaires</Link>
      <h1 className="text-2xl font-semibold text-gray-800 mt-2 mb-4">{questionnaire.title}</h1>
      <ScreeningNav />

      <form noValidate onSubmit={saveMeta} className="bg-white rounded-xl shadow p-6 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <input
            className="w-full rounded-md border p-2"
            value={meta.title}
            onChange={(e) => setMeta({ ...meta, title: e.target.value })}
          />
          <FieldError message={metaErrors.title} />
        </div>
        <select
          className="rounded-md border p-2"
          value={meta.assessment_role_id}
          onChange={(e) => setMeta({ ...meta, assessment_role_id: e.target.value })}
        >
          <option value="">Select role</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>{role.name}</option>
          ))}
        </select>
        <div className="md:col-span-2">
          <textarea
            className="w-full rounded-md border p-2"
            value={meta.description}
            onChange={(e) => setMeta({ ...meta, description: e.target.value })}
          />
          <FieldError message={metaErrors.description} />
        </div>
        <select
          className="rounded-md border p-2"
          value={meta.status}
          onChange={(e) => setMeta({ ...meta, status: e.target.value })}
        >
          <option value="draft">Draft</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
        <button type="submit" className="bg-indigo-600 text-white rounded-md py-2">Save questionnaire</button>
      </form>

      <form noValidate onSubmit={addQuestion} className="bg-white rounded-xl shadow p-6 mb-6 space-y-3">
        <h2 className="text-lg font-semibold">Add question</h2>
        <textarea
          className="w-full rounded-md border p-2"
          placeholder="Question prompt"
          value={questionForm.prompt}
          onChange={(e) => setQuestionForm({ ...questionForm, prompt: e.target.value })}
        />
        <FieldError message={questionErrors.prompt} />
        <select
          className="w-full rounded-md border p-2"
          value={questionForm.type}
          onChange={(e) => setQuestionForm({ ...questionForm, type: e.target.value })}
        >
          <option value="multiple_choice">Multiple choice</option>
          <option value="short_answer">Short answer</option>
        </select>
        {questionForm.type === "multiple_choice" ? (
          <>
            {["A", "B", "C", "D"].map((key) => (
              <input
                key={key}
                className="w-full rounded-md border p-2"
                placeholder={`Option ${key}`}
                value={questionForm[`option${key}`]}
                onChange={(e) => setQuestionForm({ ...questionForm, [`option${key}`]: e.target.value })}
              />
            ))}
            <FieldError message={questionErrors.options} />
            <select
              className="w-full rounded-md border p-2"
              value={questionForm.correct_option}
              onChange={(e) => setQuestionForm({ ...questionForm, correct_option: e.target.value })}
            >
              {["A", "B", "C", "D"].map((key) => (
                <option key={key} value={key}>Correct option {key}</option>
              ))}
            </select>
            <FieldError message={questionErrors.correct_option} />
          </>
        ) : (
          <>
            <input
              className="w-full rounded-md border p-2"
              placeholder="Expected answer"
              value={questionForm.correct_option}
              onChange={(e) => setQuestionForm({ ...questionForm, correct_option: e.target.value })}
            />
            <FieldError message={questionErrors.correct_option} />
          </>
        )}
        <input
          type="number"
          min="1"
          max="20"
          className="w-full rounded-md border p-2"
          value={questionForm.points}
          onChange={(e) => setQuestionForm({ ...questionForm, points: e.target.value })}
        />
        <FieldError message={questionErrors.points} />
        <button type="submit" className="bg-indigo-600 text-white rounded-md px-4 py-2">Add question</button>
      </form>

      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Questions</h2>
        {questionnaire.questions?.length ? (
          <ol className="space-y-4">
            {questionnaire.questions.map((question, index) => (
              <li key={question.id} className="border rounded-lg p-4">
                <div className="flex justify-between gap-4">
                  <p className="font-medium">{index + 1}. {question.prompt}</p>
                  <button onClick={() => deleteQuestion(question.id)} className="text-red-600 text-sm">Delete</button>
                </div>
                <p className="text-sm text-gray-500 mt-1 capitalize">{question.type.replace("_", " ")} · {question.points} pts</p>
                {question.options && (
                  <ul className="mt-2 text-sm text-gray-700">
                    {question.options.map((option) => (
                      <li key={option.key}>
                        {option.key}. {option.text}
                        {option.key === question.correct_option ? " (correct)" : ""}
                      </li>
                    ))}
                  </ul>
                )}
                {question.type === "short_answer" && (
                  <p className="text-sm text-gray-700 mt-2">Expected: {question.correct_option}</p>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-gray-500">No questions yet</p>
        )}
      </div>
    </DashboardLayout>
  );
}
