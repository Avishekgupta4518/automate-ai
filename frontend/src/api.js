import axios from "axios";

const api = axios.create({
  baseURL: "https://automate-ai-8gn6.onrender.com",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
  },
});

export default api;
