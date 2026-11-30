import React, { useCallback, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login";
import { me } from "./features/auth";
import { useDispatch, useSelector } from "react-redux";
import { setUserData } from "./redux/userSlice";
import Home from "./pages/Home";
import Agents from "./pages/Agents";
import Integration from "./pages/Integration";
import CreateAgent from "./pages/CreateAgent";
import { setAgents, setAgentsLoading } from "./redux/agentSlice";
import { getAllAgents } from "./features/agent";
import Pricing from "./pages/Pricing";

function App() {
  const dispatch = useDispatch();
  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await me();
        dispatch(setUserData(data));
      } catch (error) {
        console.log(error);
      }
    };
    fetch();
  }, [dispatch]);

  const fetchAgents = useCallback(async () => {
    dispatch(setAgentsLoading(true));
    try {
      const data = await getAllAgents();
      dispatch(setAgents(data));
      dispatch(setAgentsLoading(false));
      console.log(data);
    } catch (error) {
      console.log(error);
    } finally {
      dispatch(setAgentsLoading(false));
    }
  }, [dispatch]);
  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  const { userData } = useSelector((state) => state.user);
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={userData ? <Navigate to={"/"} /> : <Login />}
          />
          <Route
            path="/"
            element={userData ? <Home /> : <Navigate to={"/login"} />}
          />
          <Route
            path="/agents"
            element={userData ? <Agents /> : <Navigate to={"/login"} />}
          />
          <Route
            path="/integration"
            element={userData ? <Integration /> : <Navigate to={"/login"} />}
          />
           <Route
            path="/pricing"
            element={userData ? <Pricing /> : <Navigate to={"/login"} />}
          />
          <Route
            path="/agents/new"
            element={userData ? <CreateAgent /> : <Navigate to={"/login"} />}
          />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
