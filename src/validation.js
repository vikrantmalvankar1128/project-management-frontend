const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9]{1,9}$/;
const PHONE_PATTERN = /^[+0-9()\-\s]{7,30}$/;
const JIRA_URL_PATTERN = /^(https:\/\/)?[a-z0-9.-]+\.atlassian\.net\/?$/i;

export function trimValue(value) {
  return typeof value === "string" ? value.trim() : value;
}

export function required(value, label) {
  if (value === null || value === undefined || String(value).trim() === "") {
    return `${label} is required.`;
  }
  return "";
}

export function minLength(value, min, label) {
  if (!value) return "";
  if (String(value).trim().length < min) {
    return `${label} must be at least ${min} characters.`;
  }
  return "";
}

export function maxLength(value, max, label) {
  if (!value) return "";
  if (String(value).trim().length > max) {
    return `${label} must be ${max} characters or fewer.`;
  }
  return "";
}

export function email(value, label = "Email") {
  const missing = required(value, label);
  if (missing) return missing;
  if (!EMAIL_PATTERN.test(String(value).trim())) {
    return `Enter a valid ${label.toLowerCase()}.`;
  }
  return maxLength(value, 255, label);
}

export function password(value, { requiredField = true, min = 8 } = {}) {
  if (!requiredField && !value) return "";
  const missing = required(value, "Password");
  if (missing) return missing;
  if (String(value).length < min) {
    return `Password must be at least ${min} characters.`;
  }
  return "";
}

export function matches(value, other, label) {
  if (value !== other) {
    return `${label} does not match.`;
  }
  return "";
}

export function dateValue(value, label, { requiredField = true } = {}) {
  if (!value) {
    return requiredField ? `${label} is required.` : "";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    return `Enter a valid ${label.toLowerCase()}.`;
  }
  return "";
}

export function inList(value, options, label, { requiredField = true } = {}) {
  if (!value) {
    return requiredField ? `${label} is required.` : "";
  }
  if (!options.includes(value)) {
    return `Select a valid ${label.toLowerCase()}.`;
  }
  return "";
}

export function integerRange(value, { label, min, max, requiredField = false }) {
  if (value === "" || value === null || value === undefined) {
    return requiredField ? `${label} is required.` : "";
  }
  const number = Number(value);
  if (!Number.isInteger(number)) {
    return `${label} must be a whole number.`;
  }
  if (number < min || number > max) {
    return `${label} must be between ${min} and ${max}.`;
  }
  return "";
}

export function projectKey(value) {
  if (!value) return "";
  if (!PROJECT_KEY_PATTERN.test(String(value).trim().toUpperCase())) {
    return "Project key must be 2-10 characters, start with a letter, and use only letters or numbers.";
  }
  return "";
}

export function phone(value) {
  if (!value) return "";
  if (!PHONE_PATTERN.test(String(value).trim())) {
    return "Enter a valid phone number.";
  }
  return "";
}

export function jiraUrl(value) {
  const missing = required(value, "Jira site URL");
  if (missing) return missing;
  if (!JIRA_URL_PATTERN.test(String(value).trim())) {
    return "Enter a Jira Cloud URL such as https://your-domain.atlassian.net.";
  }
  return "";
}

export function normalizeJiraSiteUrl(value) {
  const trimmed = String(value || "").trim().replace(/\/$/, "");
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function csvFile(file) {
  if (!file) return "Choose a CSV file.";
  const name = file.name?.toLowerCase() || "";
  if (!name.endsWith(".csv") && file.type !== "text/csv") {
    return "Upload a .csv file.";
  }
  if (file.size > 2 * 1024 * 1024) {
    return "CSV file must be 2 MB or smaller.";
  }
  return "";
}

export function collectErrors(rules) {
  return Object.fromEntries(
    Object.entries(rules).filter(([, message]) => Boolean(message))
  );
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}

export function apiFieldErrors(error) {
  const payload = error?.response?.data;
  const source = payload?.errors || (payload?.message && typeof payload.message === "object" ? payload.message : null);
  if (!source || typeof source !== "object") {
    return {};
  }

  return Object.fromEntries(
    Object.entries(source).map(([field, messages]) => [
      field,
      Array.isArray(messages) ? messages[0] : String(messages),
    ])
  );
}

export function apiErrorMessage(error, fallback = "Something went wrong") {
  const payload = error?.response?.data;
  if (error?.response?.status === 429) {
    const retryAfter = payload?.retry_after;
    if (retryAfter) {
      return `Too many requests. Try again in ${retryAfter} seconds.`;
    }
    return payload?.message || "Too many requests. Please wait and try again.";
  }
  if (!payload) return fallback;
  if (typeof payload.message === "string" && payload.message.trim()) {
    return payload.message;
  }
  const fieldErrors = apiFieldErrors(error);
  const first = Object.values(fieldErrors)[0];
  return first || fallback;
}

export function validateLogin(values) {
  return collectErrors({
    email: email(values.email),
    password: required(values.password, "Password"),
  });
}

export function validateRegister(values) {
  return collectErrors({
    name: required(values.name, "Name") || minLength(values.name, 2, "Name") || maxLength(values.name, 255, "Name"),
    email: email(values.email),
    password: password(values.password),
    password_confirmation: required(values.password_confirmation, "Confirm password") || matches(values.password_confirmation, values.password, "Confirm password"),
  });
}

export function validateProject(values) {
  return collectErrors({
    name: required(values.name, "Title") || minLength(values.name, 2, "Title") || maxLength(values.name, 255, "Title"),
    project_key: projectKey(values.project_key),
    description: required(values.description, "Description") || minLength(values.description, 5, "Description") || maxLength(values.description, 2000, "Description"),
    due_date: dateValue(values.due_date, "Due date"),
    status: inList(values.status, ["planning", "active", "on_hold", "completed"], "Status"),
    priority: inList(values.priority, ["low", "medium", "high"], "Priority"),
  });
}

export function validateTask(values, { updating = false } = {}) {
  return collectErrors({
    project_id: required(values.project_id, "Project"),
    title: required(values.title, "Title") || minLength(values.title, 2, "Title") || maxLength(values.title, 255, "Title"),
    description: required(values.description, "Description") || minLength(values.description, 5, "Description") || maxLength(values.description, 2000, "Description"),
    due_date: dateValue(values.due_date, "Due date"),
    status: updating ? inList(values.status, ["pending", "in_progress", "completed"], "Status") : "",
    priority: inList(values.priority, ["low", "medium", "high"], "Priority"),
    issue_type: inList(values.issue_type || "task", ["epic", "story", "bug", "task", "subtask"], "Issue type"),
    parent_id: values.issue_type === "subtask" ? required(values.parent_id, "Parent") : "",
    story_points: integerRange(values.story_points, { label: "Story points", min: 0, max: 100 }),
  });
}

export function validateProfile(values) {
  return collectErrors({
    name: required(values.name, "Name") || minLength(values.name, 2, "Name") || maxLength(values.name, 255, "Name"),
    email: email(values.email),
  });
}

export function validatePasswordChange(values) {
  return collectErrors({
    current_password: required(values.current_password, "Current password"),
    password: password(values.password),
    password_confirmation: required(values.password_confirmation, "Confirm password") || matches(values.password_confirmation, values.password, "Confirm password"),
  });
}

export function validateMilestone(values) {
  return collectErrors({
    name: required(values.name, "Milestone name") || minLength(values.name, 2, "Milestone name") || maxLength(values.name, 255, "Milestone name"),
    due_date: dateValue(values.due_date, "Due date", { requiredField: false }),
  });
}

export function validateComment(values) {
  return collectErrors({
    body: required(values.body, "Comment") || minLength(values.body, 2, "Comment") || maxLength(values.body, 2000, "Comment"),
  });
}

export function validateTimeEntry(values) {
  return collectErrors({
    task_id: required(values.task_id, "Task"),
    duration_minutes: integerRange(values.duration_minutes, { label: "Minutes", min: 1, max: 1440, requiredField: true }),
    note: maxLength(values.note, 255, "Note"),
  });
}

export function validateJiraConnect(values) {
  return collectErrors({
    site_url: jiraUrl(values.site_url),
    email: email(values.email, "Atlassian email"),
    api_token: required(values.api_token, "API token") || minLength(values.api_token, 8, "API token"),
  });
}

export function validateAssessment(values) {
  return collectErrors({
    title: required(values.title, "Assessment title") || minLength(values.title, 2, "Assessment title") || maxLength(values.title, 255, "Assessment title"),
    assessment_role_id: required(values.assessment_role_id, "Role"),
    description: maxLength(values.description, 2000, "Description"),
    duration_minutes: integerRange(values.duration_minutes, { label: "Duration", min: 5, max: 180, requiredField: true }),
    pass_score: integerRange(values.pass_score, { label: "Pass score", min: 1, max: 100, requiredField: true }),
  });
}

export function validateRole(values) {
  return collectErrors({
    name: required(values.name, "Role name") || minLength(values.name, 2, "Role name") || maxLength(values.name, 255, "Role name"),
    department: maxLength(values.department, 255, "Department"),
    description: maxLength(values.description, 2000, "Description"),
    status: inList(values.status, ["active", "inactive"], "Status"),
  });
}

export function validateQuestionnaire(values) {
  return collectErrors({
    title: required(values.title, "Questionnaire title") || minLength(values.title, 2, "Questionnaire title") || maxLength(values.title, 255, "Questionnaire title"),
    description: maxLength(values.description, 2000, "Description"),
    status: values.status ? inList(values.status, ["draft", "active", "archived"], "Status") : "",
  });
}

export function validateQuestion(values) {
  const errors = {
    prompt: required(values.prompt, "Question prompt") || minLength(values.prompt, 5, "Question prompt"),
    type: inList(values.type, ["multiple_choice", "short_answer"], "Question type"),
    points: integerRange(values.points, { label: "Points", min: 1, max: 20, requiredField: true }),
  };

  if (values.type === "multiple_choice") {
    const options = ["A", "B", "C", "D"]
      .map((key) => ({ key, text: String(values[`option${key}`] || "").trim() }))
      .filter((option) => option.text);
    if (options.length < 2) {
      errors.options = "Add at least two answer options.";
    }
    if (!options.some((option) => option.key === values.correct_option)) {
      errors.correct_option = "Choose a correct option that has answer text.";
    }
  } else {
    errors.correct_option = required(values.correct_option, "Expected answer") || maxLength(values.correct_option, 255, "Expected answer");
  }

  return collectErrors(errors);
}

export function validateCandidate(values) {
  return collectErrors({
    name: required(values.name, "Candidate name") || minLength(values.name, 2, "Candidate name") || maxLength(values.name, 255, "Candidate name"),
    email: email(values.email, "Candidate email"),
    phone: phone(values.phone),
  });
}

export function validateAssessmentAnswers(questions, answers) {
  const unanswered = questions.filter((question) => !String(answers[question.id] || "").trim());
  if (unanswered.length === 0) return {};
  return { answers: `Answer all ${questions.length} questions before submitting.` };
}
