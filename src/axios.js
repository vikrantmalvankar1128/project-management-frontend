import axios from "axios"

const api = axios.create({
    //baseURL: "http://backend.test:8000/api",
    baseURL: "https://pmapp.self-developed.com/api",
});

export default api;
