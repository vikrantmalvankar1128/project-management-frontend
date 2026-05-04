import { Link, Route, BrowserRouter as Router, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import Projects from "./pages/Projects";
import AddProject from "./pages/AddProject";
import AddTask from "./pages/AddTask";
import EditProject from "./pages/EditProject";
import EditTask from "./pages/EditTask";
import Tasks from "./pages/Tasks";
import ProjectDetails from "./pages/ProjectDetails";
import { ToastContainer } from "react-toastify";

function Layout(){
  const location = useLocation();

  //Show Navbar only to these pages
  const showNavBar = ["/", "/login", "/register"].includes(location.pathname);

  return(
    <>
      {showNavBar && <Navbar />}

        <Routes>
          { /* Public Routes */}
          <Route path="/" element={ <Home />} />
          <Route path="/login" element={ <Login />} />
          <Route path="/register" element={ <Register />} />

          { /* Protected Routes */}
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