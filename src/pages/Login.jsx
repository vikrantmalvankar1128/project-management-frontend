import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../axios";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import FieldError from "../components/FieldError";
import { apiErrorMessage, apiFieldErrors, hasErrors, validateLogin } from "../validation";

export default function Login(){
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [guestLoading, setGuestLoading] = useState(false);
    const navigate = useNavigate();
    const {login} = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        const nextErrors = validateLogin({ email, password });
        setErrors(nextErrors);
        if (hasErrors(nextErrors)) {
            toast.error("Please fix the highlighted fields");
            return;
        }

        setLoading(true);

        try {
            const response = await api.post('/login',{
                email,
                password
            });

            const token = response.data.token;
            const user = response.data.user;
            login(token, user);
            toast.success(response.data.message);
            navigate('/dashboard');

        } catch (error) {
            setErrors(apiFieldErrors(error));
            toast.error(apiErrorMessage(error, "Something went wrong"));
        } finally{
            setLoading(false);
        }
    }

    const handleGuestLogin = async () => {
        setGuestLoading(true);
        try {
            const response = await api.post("/guest-login");
            login(response.data.token, response.data.user);
            toast.success(response.data.message);
            navigate("/dashboard");
        } catch (error) {
            toast.error(apiErrorMessage(error, "Unable to start a guest session"));
        } finally {
            setGuestLoading(false);
        }
    }

     return (
        <div className="flex justify-center items-center h-screen">
            <form noValidate onSubmit={handleSubmit}  className="bg-white text-gray-500 max-w-[340px] w-full mx-4 md:p-6 p-4 py-8 text-left text-sm rounded-xl shadow-[0px_0px_10px_0px] shadow-black/10">
                <h2 className="text-2xl font-bold mb-9 text-center text-gray-800">Welcome Back</h2>
                <div className="flex items-center my-2 border bg-indigo-500/5 border-gray-500/10 rounded gap-1 pl-2">
                    <svg width="18" height="18" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="m2.5 4.375 3.875 2.906c.667.5 1.583.5 2.25 0L12.5 4.375" stroke="#6B7280" strokeOpacity=".6" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M11.875 3.125h-8.75c-.69 0-1.25.56-1.25 1.25v6.25c0 .69.56 1.25 1.25 1.25h8.75c.69 0 1.25-.56 1.25-1.25v-6.25c0-.69-.56-1.25-1.25-1.25Z" stroke="#6B7280" strokeOpacity=".6" strokeWidth="1.3" strokeLinecap="round"/>
                    </svg>
                    <input 
                    className="w-full outline-none bg-transparent py-2.5" 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email" />
                </div>
                <FieldError message={errors.email} />
                <div className="flex items-center mt-2 mb-1 border bg-indigo-500/5 border-gray-500/10 rounded gap-1 pl-2">
                    <svg width="13" height="17" viewBox="0 0 13 17" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M13 8.5c0-.938-.729-1.7-1.625-1.7h-.812V4.25C10.563 1.907 8.74 0 6.5 0S2.438 1.907 2.438 4.25V6.8h-.813C.729 6.8 0 7.562 0 8.5v6.8c0 .938.729 1.7 1.625 1.7h9.75c.896 0 1.625-.762 1.625-1.7zM4.063 4.25c0-1.406 1.093-2.55 2.437-2.55s2.438 1.144 2.438 2.55V6.8H4.061z" fill="#6B7280"/>
                    </svg>
                    <input 
                    className="w-full outline-none bg-transparent py-2.5" 
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password" />
                </div>
                <FieldError message={errors.password} />
                <button type="submit" className="w-full mt-4 mb-3 bg-indigo-500 hover:bg-indigo-600/90 transition py-2.5 rounded text-white font-medium">
                {loading ? "Submitting..." : "Log In" }</button>

                <button
                    type="button"
                    onClick={handleGuestLogin}
                    disabled={guestLoading}
                    className="w-full mb-3 border border-indigo-500 text-indigo-600 hover:bg-indigo-50 transition py-2.5 rounded font-medium"
                >
                    {guestLoading ? "Starting guest session..." : "Continue as Guest"}
                </button>
                
                <p className="text-center mt-4">Don't have an account? <a href="/register" className="text-blue-500 underline">Signup</a></p>
            </form>
        </div>
    );
}
