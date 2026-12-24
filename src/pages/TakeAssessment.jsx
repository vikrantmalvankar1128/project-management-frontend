import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../axios";
import { toast } from "react-toastify";
import FieldError from "../components/FieldError";
import { apiErrorMessage, hasErrors, validateAssessmentAnswers } from "../validation";

export default function TakeAssessment() {
  const { token } = useParams();
  const [payload, setPayload] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});

  const load = async () => {
    try {
      const response = await api.get(`/screen/${token}`);
      setPayload(response.data);
      setRemaining(response.data.remaining_seconds);
      setSubmitted(response.data.candidate.status === "submitted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to open screening link");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  useEffect(() => {
    if (remaining === null || submitted || payload?.candidate?.status !== "in_progress") {
      return undefined;
    }

    const timer = setInterval(() => {
      setRemaining((value) => {
        if (value === null) return value;
        if (value <= 1) {
          clearInterval(timer);
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [remaining, submitted, payload]);

  const questions = payload?.assessment?.questions || [];
  const started = payload?.candidate?.status === "in_progress";

  const formattedTime = useMemo(() => {
    if (remaining === null) return null;
    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }, [remaining]);

  const start = async () => {
    setBusy(true);
    try {
      const response = await api.post(`/screen/${token}/start`);
      setPayload(response.data);
      setRemaining(response.data.remaining_seconds);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to start assessment");
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e, { force = false } = {}) => {
    e?.preventDefault();
    if (!force) {
      const nextErrors = validateAssessmentAnswers(questions, answers);
      setErrors(nextErrors);
      if (hasErrors(nextErrors)) {
        toast.error(nextErrors.answers);
        return;
      }
    }

    setBusy(true);
    try {
      await api.post(`/screen/${token}/submit`, {
        answers: questions.map((question) => ({
          question_id: question.id,
          answer: answers[question.id] || "",
        })),
      });
      setSubmitted(true);
      toast.success("Assessment submitted");
    } catch (error) {
      toast.error(apiErrorMessage(error, "Unable to submit assessment"));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (remaining === 0 && started && !submitted && !busy) {
      submit(null, { force: true });
    }
  }, [remaining]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading screening.....</div>;
  }

  if (!payload) {
    return <div className="min-h-screen flex items-center justify-center">This screening link is not available.</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow px-6 py-4">
        <p className="text-sm text-indigo-600 font-semibold">PM-APP Screening</p>
        <h1 className="text-2xl font-bold text-gray-800">{payload.assessment.title}</h1>
        <p className="text-sm text-gray-500">{payload.assessment.role} · Candidate {payload.candidate.name}</p>
      </header>

      <main className="max-w-3xl mx-auto p-6">
        {submitted ? (
          <div className="bg-white rounded-xl shadow p-8 text-center">
            <h2 className="text-xl font-semibold mb-2">Assessment submitted</h2>
            <p className="text-gray-600">Thank you. The recruiter will review your screening result.</p>
          </div>
        ) : !started ? (
          <div className="bg-white rounded-xl shadow p-8">
            <p className="text-gray-700 mb-4">{payload.assessment.description}</p>
            <p className="text-sm text-gray-500 mb-6">
              Duration {payload.assessment.duration_minutes} minutes. Answer every question before submitting.
            </p>
            <button
              onClick={start}
              disabled={busy}
              className="bg-indigo-600 text-white px-6 py-2 rounded-md"
            >
              {busy ? "Starting..." : "Start assessment"}
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="space-y-4">
            <div className="bg-white rounded-xl shadow p-4 flex justify-between">
              <span>{questions.length} questions</span>
              <span className="font-semibold">Time left {formattedTime}</span>
            </div>
            <FieldError message={errors.answers} />
            {questions.map((question, index) => (
              <div key={question.id} className="bg-white rounded-xl shadow p-5">
                <p className="font-medium mb-3">{index + 1}. {question.prompt}</p>
                {question.type === "multiple_choice" ? (
                  <div className="space-y-2">
                    {(question.options || []).map((option) => (
                      <label key={option.key} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          value={option.key}
                          checked={answers[question.id] === option.key}
                          onChange={(e) => setAnswers({ ...answers, [question.id]: e.target.value })}
                        />
                        <span>{option.key}. {option.text}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <input
                    className="w-full rounded-md border p-2"
                    value={answers[question.id] || ""}
                    onChange={(e) => setAnswers({ ...answers, [question.id]: e.target.value })}
                    placeholder="Your answer"
                  />
                )}
              </div>
            ))}
            <button
              type="submit"
              disabled={busy}
              className="w-full bg-indigo-600 text-white rounded-md py-3"
            >
              {busy ? "Submitting..." : "Submit assessment"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
