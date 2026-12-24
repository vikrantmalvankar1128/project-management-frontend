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
  required,
  validateCandidate,
  validateQuestion,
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

export default function AssessmentDetails() {
  const { id } = useParams();
  const { token } = useAuth();
  const authHeaders = { Authorization: `Bearer ${token}` };
  const [assessment, setAssessment] = useState(null);
  const [questionnaires, setQuestionnaires] = useState([]);
  const [questionnaireId, setQuestionnaireId] = useState("");
  const [loading, setLoading] = useState(true);
  const [questionForm, setQuestionForm] = useState(emptyQuestion);
  const [candidateForm, setCandidateForm] = useState({ name: "", email: "", phone: "" });
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [questionErrors, setQuestionErrors] = useState({});
  const [candidateErrors, setCandidateErrors] = useState({});
  const [questionnaireError, setQuestionnaireError] = useState("");

  const load = async () => {
    try {
      const [assessmentResponse, questionnaireResponse] = await Promise.all([
        api.get(`/assessments/${id}`, { headers: authHeaders }),
        api.get("/questionnaires", { headers: authHeaders }),
      ]);
      setAssessment(assessmentResponse.data);
      setQuestionnaires(questionnaireResponse.data);
      setQuestionnaireId(assessmentResponse.data.questionnaire_id || "");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load assessment");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id, token]);

  const updateStatus = async (status) => {
    try {
      await api.put(`/assessments/${id}`, { status }, { headers: authHeaders });
      toast.success(`Assessment ${status}`);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update assessment");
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
      await api.post(`/assessments/${id}/questions`, payload, { headers: authHeaders });
      toast.success("Question added");
      setQuestionForm(emptyQuestion);
      setQuestionErrors({});
      load();
    } catch (error) {
      setQuestionErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Unable to add question"));
    }
  };

  const inviteCandidate = async (e) => {
    e.preventDefault();
    const nextErrors = validateCandidate(candidateForm);
    setCandidateErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    try {
      await api.post(`/assessments/${id}/candidates`, candidateForm, { headers: authHeaders });
      toast.success("Candidate invited");
      setCandidateForm({ name: "", email: "", phone: "" });
      setCandidateErrors({});
      load();
    } catch (error) {
      setCandidateErrors(apiFieldErrors(error));
      toast.error(apiErrorMessage(error, "Unable to invite candidate"));
    }
  };

  const openResult = async (candidateId) => {
    try {
      const response = await api.get(`/assessment-candidates/${candidateId}`, { headers: authHeaders });
      setSelectedCandidate(response.data);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load candidate result");
    }
  };

  const decide = async (candidateId, recommendation) => {
    try {
      await api.post(
        `/assessment-candidates/${candidateId}/decision`,
        { recommendation },
        { headers: authHeaders }
      );
      toast.success(recommendation === "technical_round" ? "Moved to technical round" : "Marked as not selected");
      load();
      if (selectedCandidate?.id === candidateId) {
        openResult(candidateId);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update decision");
    }
  };

  const copyLink = async (inviteToken) => {
    const link = `${window.location.origin}/screen/${inviteToken}`;
    await navigator.clipboard.writeText(link);
    toast.success("Screening link copied");
  };

  const attachQuestionnaire = async (e) => {
    e.preventDefault();
    const nextError = required(questionnaireId, "Questionnaire");
    setQuestionnaireError(nextError);
    if (nextError) {
      toast.error(nextError);
      return;
    }

    try {
      await api.put(`/assessments/${id}`, { questionnaire_id: questionnaireId }, { headers: authHeaders });
      toast.success("Questionnaire attached");
      setQuestionnaireError("");
      load();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Unable to attach questionnaire"));
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <p>Loading assessment.....</p>
      </DashboardLayout>
    );
  }

  if (!assessment) {
    return (
      <DashboardLayout>
        <p>Assessment not found</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ScreeningNav />
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link to="/screening" className="text-sm text-indigo-600">Back to screening</Link>
          <h1 className="text-2xl font-semibold text-gray-800 mt-2">{assessment.title}</h1>
          <p className="text-sm text-gray-500">
            {assessment.role_record?.name || assessment.role} · {assessment.duration_minutes} min · Pass {assessment.pass_score}%
          </p>
          <p className="text-sm text-gray-500">
            Questionnaire: {assessment.questionnaire?.title || "Custom questions"}
          </p>
        </div>
        <div className="flex gap-2">
          {assessment.status !== "published" && (
            <button onClick={() => updateStatus("published")} className="px-4 py-2 bg-green-600 text-white rounded">
              Publish
            </button>
          )}
          {assessment.status === "published" && (
            <button onClick={() => updateStatus("closed")} className="px-4 py-2 bg-gray-800 text-white rounded">
              Close
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <p className="text-gray-700">{assessment.description || "No description"}</p>
        <p className="text-sm text-gray-500 mt-2 capitalize">Status: {assessment.status}</p>
        <form noValidate onSubmit={attachQuestionnaire} className="mt-4 flex flex-col md:flex-row gap-3">
          <div className="flex-1">
            <select
              className="w-full rounded-md border p-2"
              value={questionnaireId}
              onChange={(e) => setQuestionnaireId(e.target.value)}
            >
              <option value="">Select questionnaire</option>
              {questionnaires.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} {item.role?.name ? `(${item.role.name})` : ""}
                </option>
              ))}
            </select>
            <FieldError message={questionnaireError} />
          </div>
          <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded">
            Attach questionnaire
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <form noValidate onSubmit={addQuestion} className="bg-white rounded-xl shadow p-6 space-y-3">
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
          <button type="submit" className="w-full bg-indigo-600 text-white rounded-md py-2">Add question</button>
        </form>

        <form noValidate onSubmit={inviteCandidate} className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="text-lg font-semibold">Invite candidate</h2>
          <input
            className="w-full rounded-md border p-2"
            placeholder="Candidate name"
            value={candidateForm.name}
            onChange={(e) => setCandidateForm({ ...candidateForm, name: e.target.value })}
          />
          <FieldError message={candidateErrors.name} />
          <input
            type="email"
            className="w-full rounded-md border p-2"
            placeholder="Candidate email"
            value={candidateForm.email}
            onChange={(e) => setCandidateForm({ ...candidateForm, email: e.target.value })}
          />
          <FieldError message={candidateErrors.email} />
          <input
            className="w-full rounded-md border p-2"
            placeholder="Phone (optional)"
            value={candidateForm.phone}
            onChange={(e) => setCandidateForm({ ...candidateForm, phone: e.target.value })}
          />
          <FieldError message={candidateErrors.phone} />
          <button type="submit" className="w-full bg-indigo-600 text-white rounded-md py-2">Invite candidate</button>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Questions</h2>
        {assessment.questions?.length ? (
          <ol className="space-y-4">
            {assessment.questions.map((question, index) => (
              <li key={question.id} className="border rounded-lg p-4">
                <p className="font-medium">{index + 1}. {question.prompt}</p>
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

      <div className="bg-white rounded-xl shadow overflow-x-auto mb-6">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Candidate</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Score</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Decision</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {(assessment.candidates || []).map((candidate) => (
              <tr key={candidate.id}>
                <td className="px-4 py-3">
                  <p className="font-medium">{candidate.name}</p>
                  <p className="text-xs text-gray-500">{candidate.email}</p>
                </td>
                <td className="px-4 py-3 capitalize">{candidate.status.replace("_", " ")}</td>
                <td className="px-4 py-3">
                  {candidate.percentage === null || candidate.percentage === undefined
                    ? "-"
                    : `${candidate.percentage}%`}
                </td>
                <td className="px-4 py-3 capitalize">{(candidate.recommendation || "pending").replace("_", " ")}</td>
                <td className="px-4 py-3 space-x-2 whitespace-nowrap">
                  <button onClick={() => copyLink(candidate.invite_token)} className="text-indigo-600">Copy link</button>
                  <a href={`/screen/${candidate.invite_token}`} target="_blank" rel="noreferrer" className="text-indigo-600">Open</a>
                  {candidate.status === "submitted" && (
                    <>
                      <button onClick={() => openResult(candidate.id)} className="text-indigo-600">Result</button>
                      <button onClick={() => decide(candidate.id, "technical_round")} className="text-green-600">Technical round</button>
                      <button onClick={() => decide(candidate.id, "not_selected")} className="text-red-600">Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedCandidate && (
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">{selectedCandidate.name} result</h2>
            <button onClick={() => setSelectedCandidate(null)} className="text-sm text-gray-500">Close</button>
          </div>
          <p className="mb-4">
            Score {selectedCandidate.score}/{selectedCandidate.max_score} · {selectedCandidate.percentage}% · {selectedCandidate.recommendation.replace("_", " ")}
          </p>
          <ul className="space-y-3">
            {(selectedCandidate.answers || []).map((answer) => (
              <li key={answer.id} className="border rounded p-3">
                <p className="font-medium">{answer.question?.prompt}</p>
                <p className="text-sm text-gray-600">Answer: {answer.answer || "-"}</p>
                <p className="text-sm">{answer.is_correct ? "Correct" : "Incorrect"} · {answer.awarded_points} pts</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </DashboardLayout>
  );
}
