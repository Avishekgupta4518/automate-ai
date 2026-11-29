import api from "@/api";

export const chat = async (message) => {
  try {
    const { data } = await api.post("/api/chat", {
      message,
    });
    return data;
  } catch (error) {
    console.log("Chat Error:", error.response?.data || error.message);
    throw error;
  }
};

export const agentChat = async (message, agent) => {
  try {
    console.log("Agent Chat Request:", { message, agent });

    const { data } = await api.post("/api/chat/agent", {
      message,
      agent,
    });
    console.log(data);

    return data;
  } catch (error) {
    console.log("Error Message:", error.message);
    throw error;
  }
};

export const agentResume = async ({approved, agent}) => {
  try {
    const { data } = await api.post("/api/chat/agent/resume", {
      approved,
      agent,
    });
    return data;
  } catch (error) {
    console.log("Chat Error:", error.response?.data || error.message);
    throw error;
  }
};
