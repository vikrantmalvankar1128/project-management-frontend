import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { useParams } from "react-router-dom";
import api from "../axios";
import nodeApi from "../nodeApi";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import {
    apiErrorMessage,
    apiFieldErrors,
    hasErrors,
    validateComment,
    validateMilestone,
} from "../validation";

export default function ProjectDetails() {
    const {token} = useAuth(); 
    const {id} = useParams();
    const [projectDetails, setProjectDetails] = useState([]);
    const [report, setReport] = useState(null);
    const [selectedTaskId, setSelectedTaskId] = useState("");
    const [commentBody, setCommentBody] = useState("");
    const [comments, setComments] = useState([]);
    const [milestoneName, setMilestoneName] = useState("");
    const [milestoneDueDate, setMilestoneDueDate] = useState("");
    const [milestoneErrors, setMilestoneErrors] = useState({});
    const [commentErrors, setCommentErrors] = useState({});

    const authHeaders = { Authorization: `Bearer ${token}` };

    const fetchProject = async () => {
        try {
            const response = await api.get(`/projects/${id}`,{
                headers: authHeaders
            });
            setProjectDetails(response.data);
        } catch (error) {
            console.error("Error loading project", error);
        }
    };

    const fetchReport = async () => {
        try {
            const response = await nodeApi.get(`/api/reports/projects/${id}`, {
                headers: authHeaders
            });
            setReport(response.data);
        } catch (error) {
            console.error("Error loading project report", error);
        }
    };

    useEffect(() => {
        fetchProject();
        fetchReport();
    }, [id]);

    const loadComments = async (taskId) => {
        setSelectedTaskId(taskId);
        try {
            const response = await api.get(`/tasks/${taskId}/comments`, {
                headers: authHeaders
            });
            setComments(response.data);
        } catch (error) {
            toast.error("Unable to load comments");
        }
    };

    const handleMilestoneSubmit = async (e) => {
        e.preventDefault();
        const nextErrors = validateMilestone({ name: milestoneName, due_date: milestoneDueDate });
        setMilestoneErrors(nextErrors);
        if (hasErrors(nextErrors)) {
            toast.error("Please fix the highlighted fields");
            return;
        }

        try {
            await api.post(`/projects/${id}/milestones`, {
                name: milestoneName,
                due_date: milestoneDueDate || null,
            }, {
                headers: authHeaders
            });
            setMilestoneName("");
            setMilestoneDueDate("");
            setMilestoneErrors({});
            fetchProject();
            toast.success("Milestone added");
        } catch (error) {
            setMilestoneErrors(apiFieldErrors(error));
            toast.error(apiErrorMessage(error, "Failed to add milestone"));
        }
    };

    const handleCommentSubmit = async (e) => {
        e.preventDefault();
        if (!selectedTaskId) return;

        const nextErrors = validateComment({ body: commentBody });
        setCommentErrors(nextErrors);
        if (hasErrors(nextErrors)) {
            toast.error("Please fix the highlighted fields");
            return;
        }

        try {
            await api.post(`/tasks/${selectedTaskId}/comments`, {
                body: commentBody
            }, {
                headers: authHeaders
            });
            setCommentBody("");
            setCommentErrors({});
            loadComments(selectedTaskId);
            toast.success("Comment added");
        } catch (error) {
            setCommentErrors(apiFieldErrors(error));
            toast.error(apiErrorMessage(error, "Failed to add comment"));
        }
    };

  return (
    <DashboardLayout>
      <div className="p-6 bg-gray-50 min-h-screen">
        <div className="bg-white shadow-md rounded-lg p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">
            {projectDetails?.project_key && <span className="mr-2 text-sm text-gray-500">{projectDetails.project_key}</span>}
            {projectDetails?.name}
          </h2>
          <p className="text-gray-600 mb-4">
            {projectDetails?.description}
          </p>
          <div className="flex flex-wrap gap-6">
            <div>
              <span className="text-sm text-gray-500">Due Date</span>
              <p className="text-gray-800 font-medium">{projectDetails?.due_date}</p>
            </div>
            <div>
              <span className="text-sm text-gray-500">Status</span>
              <p className="text-gray-800 font-medium">{projectDetails?.status}</p>
            </div>
            <div>
              <span className="text-sm text-gray-500">Priority</span>
              <p className="text-gray-800 font-medium">{projectDetails?.priority}</p>
            </div>
            {projectDetails?.jira_project_key && (
              <div>
                <span className="text-sm text-gray-500">Jira</span>
                <p className="text-gray-800 font-medium">{projectDetails.jira_project_key}</p>
              </div>
            )}
            {report && (
              <div>
                <span className="text-sm text-gray-500">Completion</span>
                <p className="text-gray-800 font-medium">{report.tasks.completion_rate}%</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white shadow-md rounded-lg p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Milestones</h3>
          {projectDetails.milestones?.length ? (
            <div className="space-y-2 mb-4">
              {projectDetails.milestones.map((milestone) => (
                <div key={milestone.id} className="flex flex-wrap items-center justify-between border rounded-md p-3">
                  <div>
                    <p className="font-medium text-gray-800">{milestone.name}</p>
                    <p className="text-sm text-gray-500">{milestone.status}{milestone.due_date ? ` · due ${milestone.due_date}` : ""}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 mb-4">No milestones yet</p>
          )}
          <form noValidate onSubmit={handleMilestoneSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <input
                value={milestoneName}
                onChange={(e) => setMilestoneName(e.target.value)}
                placeholder="Milestone name"
                className="w-full rounded-md border-gray-300 shadow-sm p-2"
              />
              <FieldError message={milestoneErrors.name} />
            </div>
            <div>
              <input
                type="date"
                value={milestoneDueDate}
                onChange={(e) => setMilestoneDueDate(e.target.value)}
                className="w-full rounded-md border-gray-300 shadow-sm p-2"
              />
              <FieldError message={milestoneErrors.due_date} />
            </div>
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
              Add milestone
            </button>
          </form>
        </div>

        {projectDetails.tasks?.length == 0 ? (
            <p className="text-grey-600">No Tasks Found</p>
        ) : (
            <div className="overflow-x-auto bg-white shadow-md rounded-lg mb-8">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">S.No</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Key</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Summary</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Epic</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Milestone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Comments</th>
                </tr>
                </thead>
                
                <tbody className="divide-y divide-gray-200">
                { projectDetails.tasks?.map((task) => (
                    <tr key={task.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">{task.id}</td>
                        <td className="px-6 py-4 text-gray-700">{task.issue_key || task.jira_issue_key || "-"}</td>
                        <td className="px-6 py-4 capitalize text-gray-700">{task.issue_type === "story" ? "User story" : task.issue_type || "task"}</td>
                        <td className="px-6 py-4 font-medium text-gray-900">
                          {task.title}
                          {task.jira_issue_key && <span className="ml-2 text-xs text-gray-500">{task.jira_issue_key}</span>}
                        </td>
                        <td className="px-6 py-4 text-gray-700">{task.epic?.title || "-"}</td>
                        <td className="px-6 py-4 text-gray-700">{task.milestone?.name || "-"}</td>
                        <td className="px-6 py-4 text-gray-700">{task.description}</td>
                        <td className="px-6 py-4 text-gray-700">{task.priority}</td>
                        <td className="px-6 py-4 text-yellow-600 font-medium">{task.status}</td>
                        <td className="px-6 py-4 text-gray-700">{task.due_date}</td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => loadComments(task.id)}
                            className="px-3 py-1 bg-indigo-500 text-white text-sm rounded hover:bg-indigo-600"
                          >
                            View
                          </button>
                        </td>
                    </tr>  
                ))}  
                </tbody>
            </table>
            </div>
        ) }

        {selectedTaskId && (
          <div className="bg-white shadow-md rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Task Comments</h3>
            <div className="space-y-3 mb-4">
              {comments.length === 0 ? (
                <p className="text-gray-500">No comments yet</p>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="border rounded-md p-3">
                    <p className="text-gray-800">{comment.body}</p>
                    <p className="text-xs text-gray-500 mt-1">{comment.user?.name}</p>
                  </div>
                ))
              )}
            </div>
            <form noValidate onSubmit={handleCommentSubmit} className="space-y-3">
              <textarea
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                rows="3"
                placeholder="Write a comment"
                className="w-full rounded-md border-gray-300 shadow-sm p-2"
              />
              <FieldError message={commentErrors.body} />
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                Add Comment
              </button>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
