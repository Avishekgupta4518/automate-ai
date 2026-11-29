import Agent from "../models/agent.model.js";
import { createAgentGraph, resumeAgentGraph } from "../utils/agentGraph.js";
import { HumanMessage } from "@langchain/core/messages";
import mongoose from "mongoose";

const defaultAgent = {
  instructions: "You are AutoMate AI, a helpful personal assistant.",
};

export const chat = async (req, res) => {
  try {
    const { message } = req.body;
    const threadId = String(req.user._id);

    if (!threadId || !message) {
      return res.status(400).json({
        message: "Message and ThreadId required",
      });
    }

    const graph = await createAgentGraph(defaultAgent, threadId);

    const data = await graph.invoke(
      {
        messages: [new HumanMessage(message)],
      },
      {
        configurable: {
          thread_id: threadId,
        },
      },
    );

    const lastMessage = data.messages[data.messages.length - 1];

    return res.status(200).json({
      success: true,
      aiResponse: lastMessage?.content || "",
      interrupted: Boolean(data.__interrupt__?.length),
      interrupts: (data.__interrupt__ || []).map((item) => ({
        id: item.id,
        value: item.value,
      })),
    });
  } catch (error) {
    console.error("Chat Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Chat request failed",
    });
  }
};

export const agentChat = async (req, res) => {
  try {
    const { message, agent } = req.body;

    if (!message?.trim() || !agent) {
      return res.status(400).json({
        message: "Message and Agent ID required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(agent)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Agent ID",
      });
    }

    const existingAgent = await Agent.findOne({
      _id: agent,
      userId: req.user._id,
    });

    if (!existingAgent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found",
      });
    }
    const threadId = `${req.user._id.toString()}:${existingAgent?._id}`;
    const graph = await createAgentGraph(existingAgent, req.user._id);
    const result = await graph.invoke(
      {
        messages: [new HumanMessage(message)],
      },
      {
        configurable: {
          thread_id: threadId,
        },
        recursionLimit: 5,
      },
    );

    console.log(result);
    const lastMessage = result.messages[result.messages.length - 1];

    return res.status(200).json({
      aiResponse: lastMessage?.content || "",
      interrupted: Boolean(result.__interrupt__?.length),
      interrupts: (result.__interrupt__ || []).map((item) => ({
        id: item.id,
        value: item.value,
      })),
    });
  } catch (error) {
    console.error("Agent Chat Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Agent chat controller error",
    });
  }
};

export const approveTool = async (req, res) => {
  try {
    const { agent, approved } = req.body;
    const isDefaultAgent =
      agent === null || agent === undefined || agent === "";

    if (!isDefaultAgent && !mongoose.Types.ObjectId.isValid(agent)) {
      return res.status(400).json({
        success: false,
        message: "Invalid agent ID.",
      });
    }

    if (typeof approved !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "approved must be true or false.",
      });
    }

    const userId = req.user._id.toString();
    let agentToResume = defaultAgent;
    let threadId = userId;

    if (!isDefaultAgent) {
      agentToResume = await Agent.findOne({
        _id: agent,
        userId: req.user._id,
      });

      if (!agentToResume) {
        return res.status(404).json({
          success: false,
          message: "Agent not found.",
        });
      }

      threadId = `${userId}:${agentToResume._id.toString()}`;
    }

    const result = await resumeAgentGraph({
      agent: agentToResume,
      threadId,
      userId,
      approved,
    });

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to process tool approval.",
    });
  }
};
