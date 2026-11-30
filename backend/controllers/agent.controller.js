import Agent from "../models/agent.model.js";

export const createAgent = async (req, res) => {
  try {
    const { name, knowledgeBase, instructions, tools } = req.body;

    if (
      typeof name !== "string" ||
      typeof knowledgeBase !== "string" ||
      typeof instructions !== "string" ||
      !Array.isArray(tools) ||
      !name.trim() ||
      !knowledgeBase.trim() ||
      !instructions.trim()
    ) {
      return res.status(400).json({
        message: "Send all details",
      });
    }
    const existingAgentName = await Agent.findOne({
      name: name.trim(),
      userId: req.user._id,
    });

    if (existingAgentName) {
      return res.status(400).json({
        message: "Agent's name should be unique!",
      });
    }
    const userId = req.user._id;

    const agent = await Agent.create({
      name: name.trim(),
      knowledgeBase: knowledgeBase.trim(),
      instructions: instructions.trim(),
      tools: [...new Set(tools)],
      userId,
    });

    return res.status(201).json(agent);
  } catch (error) {
    return res.status(500).json({
      message: `Create agent error: ${error.message}`,
    });
  }
};

export const getAllAgent = async (req, res) => {
  try {
    const userId = req.user?._id;
    const agent = await Agent.find({ userId });
    return res.status(200).json(agent);
  } catch (error) {
    return res.status(500).json({
      message: `Get all agent error: ${error.message}`,
    });
  }
};
export const getAgentById = async (req, res) => {
  try {
    const userId = req.user?._id;
    const agentId = req.params.id;

    const agent = await Agent.findOne({ _id: agentId, userId });

    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    return res.status(200).json(agent);
  } catch (error) {
    return res.status(500).json({
      message: `Get agent by id error: ${error.message}`,
    });
  }
};

export const deleteAgent = async (req, res) => {
  try {
    const userId = req.user?._id;
    const agentId = req.params.id;

    const agent = await Agent.findOneAndDelete({ _id: agentId, userId });

    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    return res.status(200).json(agent);
  } catch (error) {
    return res.status(500).json({
      message: `Delete agent error: ${error.message}`,
    });
  }
};
