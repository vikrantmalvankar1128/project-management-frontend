import { useEffect, useState } from "react";
import api from "../axios";
import DashboardLayout from "../components/DashboardLayout";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";

export default function Projects() {
    const {token} = useAuth();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [priority, setPriority] = useState("");

    const fetchProjects = async () => {
        try {
            const response = await api.get('/projects', {
                headers : {
                    Authorization : `Bearer ${token}`
                },
                params: {
                    search: search || undefined,
                    status: status || undefined,
                    priority: priority || undefined,
                }
            });
            setProjects(response.data);
        } catch (error) {
            console.error("Error fetching projects:", error);
        } finally{
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects(); 
    }, [search, status, priority]);

    const handleDelete = async (id) => {
        const confirmDelete = window.confirm("Are you sure to delete this project?");

        if(!confirmDelete) return;

        try {
            await api.delete(`/projects/${id}`, {
                headers:{
                    Authorization : `Bearer ${token}`,
                }
            });

            setProjects(projects.filter((project) => project.id !== id));
            toast.success("Project delete successfully");
        } catch (error) {
            console.error("Error deleting project:", error);
            toast.error("Something went wrong!!");
        }
    }

  return (
    <DashboardLayout>
      <div className="p-6 bg-gray-50 min-h-screen">

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-gray-800 mb-6">Projects</h1>
          <div className="flex gap-2">
            <Link to="/jira" className="px-4 py-2 bg-gray-800 text-white text-sm rounded hover:bg-gray-900 transition">Jira</Link>
            <Link to="/project/add" className="px-4 py-2 bg-green-500 text-white text-sm rounded hover:bg-green-600 transition">Add New</Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects"
            className="rounded-md border-gray-300 shadow-sm p-2 bg-white"
          />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-md border-gray-300 shadow-sm p-2 bg-white">
            <option value="">All statuses</option>
            <option value="planning">Planning</option>
            <option value="active">Active</option>
            <option value="on_hold">On Hold</option>
            <option value="completed">Completed</option>
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="rounded-md border-gray-300 shadow-sm p-2 bg-white">
            <option value="">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>

        {loading ? (
            <p className="text-grey-600">Loading Projects.....</p>
        ): projects.length === 0 ? (
            <p className="text-grey-600">No Projects Found</p>
        ): (
            <div className="overflow-x-auto bg-white shadow-md rounded-lg">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">S.No</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Jira</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
                </thead>

                <tbody className="divide-y divide-gray-200">
                    {projects.map((project) => (
                        <tr key={project.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">{project.id}</td>
                            <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                              <span className="mr-2 text-xs text-gray-500">{project.project_key}</span>
                              {project.name}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-gray-700">{project.description}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-gray-700">{project.status}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-gray-700">{project.priority}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-gray-700">{project.due_date}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-gray-700">{project.jira_project_key || "-"}</td>
                            <td className="px-6 py-4 whitespace-nowrap flex gap-2">
                            <Link to={`/project-details/${project.id}`} className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition">View</Link>
                            <Link to={`/project/edit/${project.id}`} className="px-3 py-1 bg-yellow-400 text-white text-sm rounded hover:bg-yellow-500 transition">Edit</Link>
                            <button onClick={() =>handleDelete(project.id)} className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition">Delete</button>
                            </td>
                        </tr>                        
                    ))}                
                </tbody>
            </table>
            </div>
        )}
      </div>
    </DashboardLayout>
  );
}
