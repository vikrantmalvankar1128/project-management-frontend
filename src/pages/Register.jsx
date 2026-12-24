import { useState } from "react";
import api from "../axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import FieldError from "../components/FieldError";
import { apiErrorMessage, apiFieldErrors, hasErrors, validateRegister } from "../validation";

export default function Register(){

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [passwordConfirmation, setPasswordConfirmation] = useState("");
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    
    const handleSubmit = async (e) => {
        e.preventDefault();
        const nextErrors = validateRegister({
            name,
            email,
            password,
            password_confirmation: passwordConfirmation,
        });
        setErrors(nextErrors);
        if (hasErrors(nextErrors)) {
            toast.error("Please fix the highlighted fields");
            return;
        }

        setLoading(true);

        try {
            const response = await api.post('/register',{
                name,
                email,
                password,
                password_confirmation: passwordConfirmation,
            });
            toast.success(response.data.message);
            navigate('/login');

        } catch (error) {
            setErrors(apiFieldErrors(error));
            toast.error(apiErrorMessage(error, "Something went wrong"));
        } finally{
            setLoading(false);
        }
    }

     return (
        <div className="flex justify-center items-center h-screen">
            <form noValidate onSubmit={handleSubmit} className="bg-white text-gray-500 w-full max-w-[340px] mx-4 md:p-6 p-4 py-8 text-left text-sm rounded-lg shadow-[0px_0px_10px_0px] shadow-black/10">
                <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Sign Up</h2>
            
                <input 
                id="name" 
                className="w-full border mt-1 bg-indigo-500/5 mb-1 border-gray-500/10 outline-none rounded py-2.5 px-3" 
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)} 
                placeholder="Name" />
                <FieldError message={errors.name} />

                <input 
                id="email" 
                className="w-full border mt-1 bg-indigo-500/5 mb-1 border-gray-500/10 outline-none rounded py-2.5 px-3" 
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email" />
                <FieldError message={errors.email} />

                <input id="password" 
                className="w-full border mt-1 bg-indigo-500/5 mb-1 border-gray-500/10 outline-none rounded py-2.5 px-3" 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="Password" />
                <FieldError message={errors.password} />

                <input id="password_confirmation" 
                className="w-full border mt-1 bg-indigo-500/5 mb-1 border-gray-500/10 outline-none rounded py-2.5 px-3" 
                type="password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)} 
                placeholder="Confirm password" />
                <FieldError message={errors.password_confirmation} />
            
                <button className="w-full mt-4 mb-3 bg-indigo-500 hover:bg-indigo-600 transition-all active:scale-95 py-2.5 rounded text-white font-medium">
                    {loading ? "Creating..." : "Create Account"}
                </button>

                <p className="text-center mt-4">Already have an account? <a href="/login" className="text-blue-500 underline">Log In</a></p>
            </form>
        </div>
    );
}
