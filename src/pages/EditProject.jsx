import DashboardLayout from "../components/DashboardLayout";
import { useEffect, useState } from "react";
import api from "../axios";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import { apiErrorMessage, apiFieldErrors, hasErrors, validateProject } from "../validation";

export default function EditProject() {

    const { token, user } = useAuth();
    const {id} = useParams();
    const [ title, setTitle] = useState("");
    const [ projectKey, setProjectKey] = useState("");
    const [ description, setDescription] = useState("");
    const [ dueDate, setDueDate] = useState("");
    const [ status, setStatus] = useState("active");
    const [ priority, setPriority] = useState("medium");
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    // Fetch project data from backend API
    useEffect(() => {
        const fetchProject = async () => {
            try {
                //const token = localStorage.getItem("token");
                const response = await api.get(`/projects/${id}`, {
                    headers : {
                        Authorization : `Bearer ${token}`,
                    }
                });

                setTitle(response.data.name);
                setProjectKey(response.data.project_key || "");
                setDescription(response.data.description);
                setDueDate(response.data.due_date);
                setStatus(response.data.status || "active");
                setPriority(response.data.priority || "medium");

            } catch (error) {
                console.log("Error Loading Project");
            }
        }

        fetchProject();
        
    }, [id]);

    const handleUpdate = async (e) => {
        e.preventDefault();
        const nextErrors = validateProject({
            name: title,
            project_key: projectKey,
            description,
            due_date: dueDate,
            status,
            priority,
        });
        setErrors(nextErrors);
        if (hasErrors(nextErrors)) {
            toast.error("Please fix the highlighted fields");
            return;
        }

        setLoading(true);

        try {
            await api.put(`/projects/${id}`, {
                    name: title,
                    project_key: projectKey,
                    description: description,
                    due_date: dueDate,
                    status: status,
                    priority: priority
                }, {
                    headers: {
                        Authorization: `Bearer ${token}` 
                    }
            });

            toast.success("Project edited successfully");
            navigate('/projects');
            
        } catch (error) {
            setErrors(apiFieldErrors(error));
            toast.error(apiErrorMessage(error, "Failed to update project"));
        }finally{
            setLoading(false);
        }

    }

  return (
    <DashboardLayout>
      <div className="p-6 bg-gray-50 min-h-screen">
        <div className="w-full bg-white shadow-md rounded-lg p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">
            Edit Project
          </h2>

          <form noValidate className="space-y-4 w-full" onSubmit={handleUpdate}>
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
              <FieldError message={errors.name} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Project key
              </label>
              <input
                type="text"
                value={projectKey}
                onChange={(e) => setProjectKey(e.target.value.toUpperCase())}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
              />
              <FieldError message={errors.project_key} />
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
              <label className="block text-sm font-medium text-gray-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2"
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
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
