import DashboardLayout from "../components/DashboardLayout";
import { useEffect, useState } from "react";
import api from "../axios";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";

export default function EditTask() {

    const { token } = useAuth();
    const {id} = useParams();
    const [ projects, setProjects] = useState([]);
    const [ projectId, setProjectId] = useState("");
    const [ title, setTitle] = useState("");
    const [ description, setDescription] = useState("");
    const [ dueDate, setDueDate] = useState("");
    const [ status, setStatus] = useState("");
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
                setDueDate(taskResponse.data.due_date);
                setStatus(taskResponse.data.status)
                setProjectId(taskResponse.data.project_id)

            } catch (error) {
                console.error("Error fetching projects:", error);
            } finally{
                setLoading(false);
            }
        };
        fetchTaskAndProjects(); 
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            //const token = localStorage.getItem("token");
            await api.put(`/tasks/${id}`, {
                    project_id: projectId,
                    title: title,
                    description: description,
                    due_date: dueDate,
                    status: status
                }, {
                    headers: {
                        Authorization: `Bearer ${token}` 
                    }
            });

            toast.success("Task edited successfully");
            navigate('/tasks');
            
        } catch (error) {
            console.log("Error updating task:", error);
            toast.error("Failed to update task");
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

          <form className="space-y-4 w-full" onSubmit={handleSubmit}>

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
                  <option value={project.id}>{project.name}</option>
                ))}
              </select>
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
                required
              />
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
                required
              ></textarea>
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
                required
              />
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
