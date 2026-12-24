import { Route, BrowserRouter as Router, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import Projects from "./pages/Projects";
import AddProject from "./pages/AddProject";
import AddTask from "./pages/AddTask";
import ImportTasks from "./pages/ImportTasks";
import EditProject from "./pages/EditProject";
import EditTask from "./pages/EditTask";
import Tasks from "./pages/Tasks";
import ProjectDetails from "./pages/ProjectDetails";
import Profile from "./pages/Profile";
import Activity from "./pages/Activity";
import Tracker from "./pages/Tracker";
import CalendarView from "./pages/CalendarView";
import Jira from "./pages/Jira";
import Screening from "./pages/Screening";
import AssessmentDetails from "./pages/AssessmentDetails";
import AssessmentRoles from "./pages/AssessmentRoles";
import Questionnaires from "./pages/Questionnaires";
import QuestionnaireDetails from "./pages/QuestionnaireDetails";
import TakeAssessment from "./pages/TakeAssessment";
import { ToastContainer } from "react-toastify";

function Layout(){
  const location = useLocation();

  const showNavBar = ["/", "/login", "/register"].includes(location.pathname);

  return(
    <>
      {showNavBar && <Navbar />}

        <Routes>
          <Route path="/" element={ <Home />} />
          <Route path="/login" element={ <Login />} />
          <Route path="/register" element={ <Register />} />
          <Route path="/screen/:token" element={ <TakeAssessment />} />

          <Route 
            path="/dashboard" 
            element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute> 
          } />

          <Route 
            path="/projects" 
            element={
            <ProtectedRoute>
              <Projects />
            </ProtectedRoute> 
          } />

          <Route 
            path="/project/add" 
            element={
            <ProtectedRoute>
              <AddProject />
            </ProtectedRoute> 
          } />

          <Route 
            path="/project/edit/:id" 
            element={
            <ProtectedRoute>
              <EditProject />
            </ProtectedRoute> 
          } />          

          <Route 
            path="/tasks" 
            element={
            <ProtectedRoute>
              <Tasks />
            </ProtectedRoute> 
          } />

          <Route 
            path="/task/add" 
            element={
            <ProtectedRoute>
              <AddTask />
            </ProtectedRoute> 
          } />

          <Route 
            path="/task/import" 
            element={
            <ProtectedRoute>
              <ImportTasks />
            </ProtectedRoute> 
          } />

          <Route 
            path="/task/edit/:id" 
            element={
            <ProtectedRoute>
              <EditTask />
            </ProtectedRoute> 
          } />
          
          <Route 
            path="/project-details/:id" 
            element={
            <ProtectedRoute>
              <ProjectDetails />
            </ProtectedRoute> 
          } />

          <Route 
            path="/activity" 
            element={
            <ProtectedRoute>
              <Activity />
            </ProtectedRoute> 
          } />

          <Route 
            path="/tracker" 
            element={
            <ProtectedRoute>
              <Tracker />
            </ProtectedRoute> 
          } />

          <Route 
            path="/calendar" 
            element={
            <ProtectedRoute>
              <CalendarView />
            </ProtectedRoute> 
          } />

          <Route 
            path="/jira" 
            element={
            <ProtectedRoute>
              <Jira />
            </ProtectedRoute> 
          } />

          <Route 
            path="/screening" 
            element={
            <ProtectedRoute>
              <Screening />
            </ProtectedRoute> 
          } />

          <Route 
            path="/screening/roles" 
            element={
            <ProtectedRoute>
              <AssessmentRoles />
            </ProtectedRoute> 
          } />

          <Route 
            path="/screening/questionnaires" 
            element={
            <ProtectedRoute>
              <Questionnaires />
            </ProtectedRoute> 
          } />

          <Route 
            path="/screening/questionnaires/:id" 
            element={
            <ProtectedRoute>
              <QuestionnaireDetails />
            </ProtectedRoute> 
          } />

          <Route 
            path="/screening/:id" 
            element={
            <ProtectedRoute>
              <AssessmentDetails />
            </ProtectedRoute> 
          } />

          <Route 
            path="/profile" 
            element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute> 
          } />
        </Routes>
        
      <ToastContainer position="top-right" theme="colored" autoClose={4000} hideProgressBar />
    </>
  )
}

function App() {

  return (
    <Router>
      <Layout />
    </Router>
  ) 
}

export default App;
