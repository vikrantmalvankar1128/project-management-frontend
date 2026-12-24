import { createContext, useContext, useState, useEffect } from "react";

// 1. Create the context
const AuthContext = createContext();

// 2. Provide context wrapper
export function AuthProvider({children}){
    const [token, setToken] = useState(localStorage.getItem("token") || null);
    const [user, setUser] = useState(localStorage.getItem("user")? JSON.parse(localStorage.getItem("user")) : null);

    //Sync changes to localstoreage whenever token/user changes

    useEffect(() =>{
        if(token){
            localStorage.setItem("token", token);
        }else{
            localStorage.removeItem("token");
        }

        if(user){
            localStorage.setItem("user", JSON.stringify(user))
        }else{
            localStorage.removeItem("user");
        }
    },[token, user]);

    const login = (token, user) =>{
        setToken(token);
        setUser(user);
    }

    const logout = () =>{
        setToken(null);
        setUser(null);
    };

    const updateUser = (nextUser) => {
        setUser(nextUser);
    };

    return(
        <AuthContext.Provider value={{ token, user, login, logout, updateUser}} >
            {children}
        </AuthContext.Provider>
    );
}

// 3. Custom hook for easier use
export function useAuth(){
    return useContext(AuthContext)
}