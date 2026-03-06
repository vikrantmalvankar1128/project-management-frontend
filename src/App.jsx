import { Link, Route, BrowserRouter as Router, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";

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
        </Routes>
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