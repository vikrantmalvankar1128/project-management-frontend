import { Navigate } from "react-router-dom";

export default function ProtectedRoute({children}){

    const token = localStorage.getItem('token');

    //If no token, redirect to login page
    if(!token){
        return <Navigate to='/login' replace />
    }
    
    //Otherwise show the page
    return children;
}