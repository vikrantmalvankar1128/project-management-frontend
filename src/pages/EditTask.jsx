import DashboardLayout from "../components/DashboardLayout";
import { useEffect, useState } from "react";
import api from "../axios";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import { apiErrorMessage, apiFieldErrors, hasErrors, validateTask } from "../validation";

export default function EditTask() {

    const { token } = useAuth();
    const {id} = useParams();
    const [ projects, setProjects] = useState([]);
    const [ projectId, setProjectId] = useState("");
    const [ title, setTitle] = useState("");
    const [ description, setDescription] = useState("");
    const [ dueDate, setDueDate] = useState("");
    const [ status, setStatus] = useState("");
    const [ priority, setPriority] = useState("medium");
    const [ issueType, setIssueType] = useState("task");
    const [ epicId, setEpicId] = useState("");
    const [ parentId, setParentId] = useState("");
    const [ milestoneId, setMilestoneId] = useState("");
    const [ storyPoints, setStoryPoints] = useState("");
    const [ epics, setEpics] = useState([]);
    const [ parents, setParents] = useState([]);
    const [ milestones, setMilestones] = useState([]);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();


    useEffect(() => {
        const fetchTaskAndProjects = async () => {
            try {
                //const token = localStorage.getItem("token");

                // Fetch All Projects
                const projectResponse = await api.get('/projects', {
                    headers : {
                        Authorization : `Bearer ${token}`,
                    }
                });
                setProjects(projectResponse.data);

                // Get Current Task Data
                const taskResponse = await api.get(`/tasks/${id}`, {
                    headers : {
                        Authorization : `Bearer ${token}`,
                    }
                });

                setTitle(taskResponse.data.title);
                setDescription(taskResponse.data.description);
                setDueDate(taskResponse.data.due_date ? String(taskResponse.data.due_date).slice(0, 10) : "");
                setStatus(taskResponse.data.status)
                setPriority(taskResponse.data.priority || "medium")
                setProjectId(taskResponse.data.project_id)
                setIssueType(taskResponse.data.issue_type || "task")
                setEpicId(taskResponse.data.epic_id || "")
                setParentId(taskResponse.data.parent_id || "")
                setMilestoneId(taskResponse.data.milestone_id || "")
                setStoryPoints(taskResponse.data.story_points ?? "")

            } catch (error) {
                console.error("Error fetching projects:", error);
            } finally{
                setLoading(false);
            }
        };
        fetchTaskAndProjects(); 
    }, [id]);

    useEffect(() => {
        if (!projectId) {
            return;
        }

        const loadRelations = async () => {
            try {
                const headers = { Authorization: `Bearer ${token}` };
                const [epicResponse, parentResponse, milestoneResponse] = await Promise.all([
                    api.get("/tasks", { headers, params: { project_id: projectId, issue_type: "epic" } }),
                    api.get("/tasks", { headers, params: { project_id: projectId } }),
                    api.get(`/projects/${projectId}/milestones`, { headers }),
                ]);
                setEpics(epicResponse.data.filter((item) => String(item.id) !== String(id)));
                setParents(parentResponse.data.filter((item) => item.issue_type !== "subtask" && String(item.id) !== String(id)));
                setMilestones(milestoneResponse.data);
            } catch (error) {
                console.error("Error loading issue relations:", error);
            }
        };

        loadRelations();
    }, [projectId, token, id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const nextErrors = validateTask({
            project_id: projectId,
            title,
            description,
            due_date: dueDate,
            status,
            priority,
            issue_type: issueType,
            parent_id: parentId,
            story_points: storyPoints,
        }, { updating: true });
        setErrors(nextErrors);
        if (hasErrors(nextErrors)) {
            toast.error("Please fix the highlighted fields");
            return;
        }

        setLoading(true);

        try {
            await api.put(`/tasks/${id}`, {
                    project_id: projectId,
                    title: title,
                    description: description,
                    due_date: dueDate,
                    status: status,
                    priority: priority,
                    issue_type: issueType,
                    epic_id: issueType === "epic" ? null : epicId || null,
                    parent_id: issueType === "subtask" ? parentId || null : null,
                    milestone_id: milestoneId || null,
                    story_points: storyPoints === "" ? null : Number(storyPoints),
                }, {
                    headers: {
                        Authorization: `Bearer ${token}` 
                    }
            });

            toast.success("Task edited successfully");
            navigate('/tasks');
            
        } catch (error) {
            setErrors(apiFieldErrors(error));
            toast.error(apiErrorMessage(error, "Failed to update task"));
        }finally{
            setLoading(false);
        }

    }

  return (
    <DashboardLayout>
      <div className="p-6 bg-gray-50 min-h-screen">
        <div className="w-full bg-white shadow-md rounded-lg p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">
            Edit Task
          </h2>

          <form noValidate className="space-y-4 w-full" onSubmit={handleSubmit}>

            {/* Project */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Select Project
              </label>
              <select value={projectId}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-200 p-2"
                onChange={(e) => setProjectId(e.target.value)}
              >
                <option value="">---Select Project---</option>
                {projects.map((project)=>(
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
              <FieldError message={errors.project_id} />
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter project title"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-200 p-2"
              />
              <FieldError message={errors.title} />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                placeholder="Enter project description"
                rows="4"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-200 p-2"
              ></textarea>
              <FieldError message={errors.description} />
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-200 p-2"
              />
              <FieldError message={errors.due_date} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Issue type</label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
              >
                <option value="epic">Epic</option>
                <option value="story">User story</option>
                <option value="bug">Bug</option>
                <option value="task">Task</option>
                <option value="subtask">Subtask</option>
              </select>
            </div>

            {issueType !== "epic" && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Epic</label>
                <select
                  value={epicId || ""}
                  onChange={(e) => setEpicId(e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
                >
                  <option value="">No epic</option>
                  {epics.map((epic) => (
                    <option key={epic.id} value={epic.id}>{epic.issue_key} · {epic.title}</option>
                  ))}
                </select>
              </div>
            )}

            {issueType === "subtask" && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Parent</label>
                <select
                  value={parentId || ""}
                  onChange={(e) => setParentId(e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
                >
                  <option value="">Select parent</option>
                  {parents.map((item) => (
                    <option key={item.id} value={item.id}>{item.issue_key} · {item.title}</option>
                  ))}
                </select>
                <FieldError message={errors.parent_id} />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700">Milestone</label>
              <select
                value={milestoneId || ""}
                onChange={(e) => setMilestoneId(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
              >
                <option value="">No milestone</option>
                {milestones.map((milestone) => (
                  <option key={milestone.id} value={milestone.id}>{milestone.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Story points</label>
              <input
                type="number"
                min="0"
                max="100"
                value={storyPoints}
                onChange={(e) => setStoryPoints(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
              />
              <FieldError message={errors.story_points} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Select Status
              </label>
              <select value={status}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-200 p-2"
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">---Select Status---</option>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
              </select>
              <FieldError message={errors.status} />
            </div>

            {/* Submit Button */}
            <div>
              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-md shadow hover:bg-blue-700 transition"
              >
                {loading ? "Submitting..." : "Submit" }
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
