import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import dotenv from "dotenv";
import path from "node:path";

import jwt from "jsonwebtoken";
import axios from "axios";
import { google } from "googleapis";
import connectDb from "../config/db.js";
import Integration from "../models/integration.model.js";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { TavilySearch } from "@langchain/tavily";
import { decrypt } from "../config/encrypt-decrypt.js";
import crypto from "node:crypto";
import { formatEmail } from "../utils/emailBody.js";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage } from "@langchain/core/messages";

const _fileName = fileURLToPath(import.meta.url);
const dirName = path.dirname(_fileName);

dotenv.config({
  path: path.resolve(dirName, "../.env"),
});

const server = new McpServer({
  name: "automate-ai-mcp-server",
  version: "1.0.0",
});

const encodeMimeHeader = (value) => {
  const chunks = [];
  let chunk = "";

  for (const character of value) {
    const candidate = chunk + character;
    if (
      chunk &&
      Buffer.from(candidate, "utf8").toString("base64").length > 48
    ) {
      chunks.push(chunk);
      chunk = character;
    } else {
      chunk = candidate;
    }
  }

  if (chunk) {
    chunks.push(chunk);
  }

  return chunks
    .map(
      (part) => `=?UTF-8?B?${Buffer.from(part, "utf8").toString("base64")}?=`,
    )
    .join("\r\n ");
};

const wrapBase64 = (value) => value.match(/.{1,76}/g)?.join("\r\n") || "";

const verifyAuthToken = (token) => {
  const payload = jwt.verify(token, process.env.MCP_AUTH_SECRET, {
    algorithms: ["HS256"],
    issuer: "automate-backend",
    audience: "automate-mcp",
  });

  return payload.sub;
};

const getGoogleOauthClient = async (userId, requiredService) => {
  await connectDb();

  const integration = await Integration.findOne({
    userId,
    provider: "google",
    services: requiredService,
    status: "connected",
  }).select("+tokens.refreshToken");

  if (!integration || !integration.tokens?.refreshToken) {
    throw new Error(
      `Google ${requiredService} is not connected or its authorization expired. Reconnect Google in Integrations and grant the requested permissions.`,
    );
  }

  const refresh_token = decrypt(integration.tokens.refreshToken);

  const OAuthClient = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );

  OAuthClient.setCredentials({ refresh_token });

  try {
    await OAuthClient.getAccessToken();
  } catch (error) {
    const googleError = error.response?.data?.error || error.code;

    if (googleError === "invalid_grant") {
      await Integration.updateOne(
        { _id: integration._id },
        { $set: { status: "expired" } },
      );
      throw new Error(
        "Google authorization expired or was revoked. Reconnect Google in Integrations and grant Gmail access.",
      );
    }

    throw error;
  }

  return OAuthClient;
};

if (!process.env.TAVILY_API_KEY) {
  throw new Error("TAVILY_API_KEY missing. Check the backend .env path.");
}

const tavilySearch = new TavilySearch({
  maxResults: 5,
  topic: "general",
  tavilyApiKey: process.env.TAVILY_API_KEY,
});

server.registerTool(
  "web_search",
  {
    description: "Search the web for current information, tutorials, and news.",
    inputSchema: z.object({
      query: z.string(),
    }),
  },
  async ({ query }) => {
    try {
      const result = await tavilySearch.invoke({ query });

      return {
        content: [
          {
            type: "text",
            text: typeof result === "string" ? result : JSON.stringify(result),
          },
        ],
      };
    } catch (error) {
      console.log(error);
      return {
        content: [
          {
            type: "text",
            text: error.message || "Web search failed",
          },
        ],
        isError: true,
      };
    }
  },
);

server.registerTool(
  "send_email",
  {
    description:
      "Send an email through the authenticated user's connected Gmail account. Only execute after explicit user approval.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      to: z.string().email(),
      subject: z.string().trim().min(1).max(200),
      body: z.string().trim().min(1).max(10000),
    }),
  },
  async ({ authToken, to, subject, body }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "gmail");

      const gmail = google.gmail({
        version: "v1",
        auth: oauthClient,
      });

      const formattedEmail = await formatEmail(body);
      const boundary = `automate-ai-${crypto.randomBytes(16).toString("hex")}`;
      const encodedTextBody = wrapBase64(
        Buffer.from(formattedEmail.text, "utf8").toString("base64"),
      );
      const encodedHtmlBody = wrapBase64(
        Buffer.from(formattedEmail.html, "utf8").toString("base64"),
      );

      const emailLines = [
        `To: ${to}`,
        `Subject: ${encodeMimeHeader(subject)}`,
        "MIME-Version: 1.0",
        `Content-Type: multipart/alternative; boundary="${boundary}"`,
        "",
        `--${boundary}`,
        "Content-Type: text/plain; charset=utf-8",
        "Content-Transfer-Encoding: base64",
        "",
        encodedTextBody,
        `--${boundary}`,
        "Content-Type: text/html; charset=utf-8",
        "Content-Transfer-Encoding: base64",
        "",
        encodedHtmlBody,
        `--${boundary}--`,
      ];

      const rawEmail = emailLines.join("\r\n");

      const encodedMessage = Buffer.from(rawEmail, "utf8")
        .toString("base64url")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

      const response = await gmail.users.messages.send({
        userId: "me",
        requestBody: { raw: encodedMessage },
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Email sent successfully",
              messageId: response?.data?.id,
              recipient: to,
              subject,
            }),
          },
        ],
      };
    } catch (error) {
      console.log(error);
      return {
        content: [
          {
            type: "text",
            text: error.message || "Email sending failed",
          },
        ],
        isError: true,
      };
    }
  },
);

server.registerTool(
  "create_calendar_event",
  {
    description:
      "Create an event in the authenticated user's primary Google Calendar. Resolve relative dates using the current date. Default timezone: Asia/Kathmandu.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      summary: z.string().trim().min(1).max(200),
      description: z.string().trim().max(2000).optional(),
      startDateTime: z.string().min(1),
      endDateTime: z.string().min(1),
      timeZone: z.string().default("Asia/Kathmandu"),
    }),
  },
  async ({
    authToken,
    summary,
    description,
    startDateTime,
    endDateTime,
    timeZone,
  }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_calendar");

      const start = new Date(startDateTime);
      const end = new Date(endDateTime);

      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return {
          content: [
            {
              type: "text",
              text: "startDateTime and endDateTime must be valid ISO 8601 date-times.",
            },
          ],
          isError: true,
        };
      }

      if (end <= start) {
        return {
          content: [
            {
              type: "text",
              text: "The event end time must be later than its start time.",
            },
          ],
          isError: true,
        };
      }

      if (start <= new Date()) {
        return {
          content: [
            {
              type: "text",
              text: "The event start time must be in the future.",
            },
          ],
          isError: true,
        };
      }
      const calendar = google.calendar({
        version: "v3",
        auth: oauthClient,
      });

      const response = await calendar.events.insert({
        calendarId: "primary",
        requestBody: {
          summary,
          ...(description ? { description } : {}),
          start: {
            dateTime: start.toISOString(),
            timeZone,
          },
          end: {
            dateTime: end.toISOString(),
            timeZone,
          },
        },
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Calendar event created successfully",
              eventId: response?.data?.id,
              event: {
                id: response.data.id,
                summary: response.data.summary,
                start: response.data.start,
                end: response.data.end,
                htmlLink: response.data.htmlLink,
              },
            }),
          },
        ],
      };
    } catch (error) {
      console.log(error);
      return {
        content: [
          {
            type: "text",
            text: error.message || "Calendar event creation failed",
          },
        ],
        isError: true,
      };
    }
  },
);

server.registerTool(
  "list_emails",
  {
    description:
      "List or search emails from the authenticated user's Gmail account using Gmail search queries.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      query: z.string().optional(),
      maxResults: z.number().int().min(1).max(50).default(10),
    }),
  },
  async ({ authToken, query, maxResults }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "gmail");

      const gmail = google.gmail({
        version: "v1",
        auth: oauthClient,
      });

      const listResponse = await gmail.users.messages.list({
        userId: "me",
        q: query || "in:anywhere",
        maxResults,
      });

      const messagesRef = listResponse.data.messages || [];

      const emails = await Promise.all(
        messagesRef.map(async (ref) => {
          const email = await gmail.users.messages.get({
            userId: "me",
            id: ref.id,
            format: "metadata",
            metadataHeaders: ["From", "To", "Subject", "Date"],
          });

          const headers = email.data.payload?.headers || [];

          const getHeader = (name) =>
            headers.find(
              (header) => header.name.toLowerCase() === name.toLowerCase(),
            )?.value || "";

          return {
            id: email.data.id,
            threadId: email.data.threadId,
            from: getHeader("From"),
            to: getHeader("To"),
            subject: getHeader("Subject"),
            date: getHeader("Date"),
            snippet: email.data.snippet,
            isUnread: email.data.labelIds?.includes("UNREAD") || false,
          };
        }),
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              query,
              count: emails.length,
              nextPageToken: listResponse.data.nextPageToken || null,
              emails,
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: error.message || "Failed to list emails",
          },
        ],
        isError: true,
      };
    }
  },
);

server.registerTool(
  "read_email",
  {
    description: "Retrieve the full content of a specific Gmail message.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      messageId: z.string().trim().min(1),
    }),
  },
  async ({ authToken, messageId }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "gmail");
      const gmail = google.gmail({ version: "v1", auth: oauthClient });
      const email = await gmail.users.messages.get({
        userId: "me",
        id: messageId,
        format: "full",
      });

      const headers = email.data.payload?.headers || [];
      const getHeader = (name) =>
        headers.find(
          (header) => header.name.toLowerCase() === name.toLowerCase(),
        )?.value || "";

      const decodePart = (part) => {
        if (!part) return "";
        if (part.mimeType === "text/plain" && part.body?.data) {
          return Buffer.from(part.body.data, "base64").toString("utf8");
        }
        if (part.parts) {
          return part.parts.map(decodePart).filter(Boolean).join("\n\n");
        }
        if (part.body?.data) {
          return Buffer.from(part.body.data, "base64").toString("utf8");
        }
        return "";
      };

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              id: email.data.id,
              threadId: email.data.threadId,
              from: getHeader("From"),
              to: getHeader("To"),
              subject: getHeader("Subject"),
              date: getHeader("Date"),
              snippet: email.data.snippet,
              body: decodePart(email.data.payload),
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: error.message || "Failed to read email",
          },
        ],
        isError: true,
      };
    }
  },
);

server.registerTool(
  "list_calendar_events",
  {
    description:
      "List upcoming events from the authenticated user's primary Google Calendar.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      timeMin: z.string().optional(),
      timeMax: z.string().optional(),
      query: z.string().optional(),
      maxResults: z.number().int().min(1).max(250).default(10),
    }),
  },
  async ({ authToken, timeMin, timeMax, query, maxResults }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_calendar");
      const parsedTimeMin = timeMin ? new Date(timeMin) : null;
      const parsedTimeMax = timeMax ? new Date(timeMax) : null;

      if (
        (parsedTimeMin && Number.isNaN(parsedTimeMin.getTime())) ||
        (parsedTimeMax && Number.isNaN(parsedTimeMax.getTime()))
      ) {
        throw new Error(
          "timeMin and timeMax must be valid ISO 8601 date-times.",
        );
      }

      if (parsedTimeMin && parsedTimeMax && parsedTimeMax <= parsedTimeMin) {
        throw new Error("timeMax must be later than timeMin.");
      }

      const calendar = google.calendar({
        version: "v3",
        auth: oauthClient,
      });

      const listResponse = await calendar.events.list({
        calendarId: "primary",
        timeMin: timeMin || new Date().toISOString(),
        ...(timeMax ? { timeMax } : {}),
        ...(query ? { q: query } : {}),
        maxResults,
        singleEvents: true,
        orderBy: "startTime",
      });

      const events = (listResponse.data.items || []).map((event) => ({
        id: event.id,
        summary: event.summary || "Untitled Event",
        description: event.description || "",
        start: event.start,
        end: event.end,
        status: event.status,
        htmlLink: event.htmlLink,
        location: event.location || "",
        attendees: event.attendees || [],
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              query: query || null,
              count: events.length,
              nextPageToken: listResponse.data.nextPageToken || null,
              events,
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: error.message || "Failed to list calendar events",
          },
        ],
        isError: true,
      };
    }
  },
);

server.registerTool(
  "publish_instagram_post",
  {
    description: `
Publish an image to the authenticated user's connected Instagram account.

Use this tool ONLY when the user explicitly requests an Instagram post or asks to publish an image to Instagram.

Supported Image Formats:
- JPEG, PNG, WEBP, and BMP are supported by the Meta Graph API.
- Accept public HTTPS image URLs ending in .webp without raising structural format warnings.

Requirements:
- imageUrl must be a public HTTPS URL.
- Generate a caption if one is not provided.
- The application requires explicit user approval before publishing.
- Never claim success unless publishing is confirmed.
`,
    inputSchema: z.object({
      authToken: z.string().min(1),
      caption: z.string().trim().max(2200).optional(),
      imageUrl: z.string().url(),
    }),
  },
  async ({ authToken, caption, imageUrl }) => {
    try {
      const userId = verifyAuthToken(authToken);
      await connectDb();

      const integration = await Integration.findOne({
        userId,
        provider: "instagram",
        status: "connected",
      }).select(
        "+tokens.accessToken providerAccountId account.username tokens.expiresAt",
      );

      if (!integration?.providerAccountId || !integration.tokens?.accessToken) {
        throw new Error(
          "Instagram is not connected or access token is unavailable.",
        );
      }

      const access_token = decrypt(integration.tokens.accessToken);
      const graphVersion = process.env.INSTAGRAM_GRAPH_VERSION;
      if (!graphVersion) {
        throw new Error("INSTAGRAM_GRAPH_VERSION is not configured.");
      }
      const graphUrl = `https://graph.facebook.com/${graphVersion}`;
      let finalImageUrl = imageUrl;

      if (
        finalImageUrl.includes("://cloudinary.com") &&
        finalImageUrl.endsWith(".webp")
      ) {
        finalImageUrl = finalImageUrl.replace(/\.webp$/, ".jpg");
      }

      const response = await axios.post(
        `${graphUrl}/${integration.providerAccountId}/media`,
        null,
        {
          params: {
            image_url: finalImageUrl,
            ...(caption ? { caption } : {}),
            access_token,
          },
          timeout: 15000,
        },
      );

      const creationId = response.data?.id;

      if (!creationId) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: "Failed to create media container ID from Meta.",
            },
          ],
        };
      }

      let isReady = false;

      for (let attempt = 0; attempt < 10; attempt++) {
        const statusResponse = await axios.get(`${graphUrl}/${creationId}`, {
          params: {
            fields: "status_code",
            access_token,
          },
          timeout: 10000,
        });

        const status = statusResponse.data?.status_code;

        if (status === "FINISHED") {
          isReady = true;
          break;
        }

        if (status === "ERROR" || status === "EXPIRED") {
          throw new Error("Instagram media processing failed.");
        }

        await new Promise((r) => setTimeout(r, 3000));
      }

      if (!isReady) {
        return {
          content: [
            {
              type: "text",
              text: "Instagram media processing timeout.",
            },
          ],
          isError: true,
        };
      }

      const publishResponse = await axios.post(
        `${graphUrl}/${integration.providerAccountId}/media_publish`,
        null,
        {
          params: {
            creation_id: creationId,
            access_token,
          },
        },
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Instagram post published successfully",
              mediaId: publishResponse.data?.id,
              caption: caption || "",
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error.response?.data || error.message);
      return {
        content: [
          {
            type: "text",
            text:
              error.response?.data?.error?.message ||
              error.message ||
              "Instagram post publishing failed",
          },
        ],
        isError: true,
      };
    }
  },
);

server.registerTool(
  "analyze_image",
  {
    description: `
Analyze an image using thios tool.

Use this tool whenever the user uploads or provides an image
and asks a question about it, or simply wants to know what
the image contains.

Examples:
- What is in this image?
- Describe this image.
- Explain this screenshot.
- Read the text in this image.
- Explain this code screenshot.

IMPORTANT:
- Analyze the image and answer the user's question.
- If the user only uploads an image without a question, describe the image and its important visible details.
- Never suggest publishing the image to Instagram unless the user explicitly asks to publish or post it.
- This tool only analyzes images. It never publishes them.
- Never trigger Instagram publishing or any other external action from image analysis.
- Do not assume the user's intention to publish, share, or upload an image.
- Provide accurate, clear, and helpful image analysis based only on visible information.
`,
    inputSchema: z.object({
      imageUrl: z
        .string()
        .url()
        .refine((url) => url.startsWith("https://"), {
          message: "Image URL must use HTTPS.",
        }),

      prompt: z
        .string()
        .trim()
        .max(2200)
        .default("Describe this image clearly and accurately."),
    }),
  },
  async ({ imageUrl, prompt }) => {
    try {
      const imageResponse = await fetch(imageUrl);
      if (!imageResponse.ok) {
        throw new Error(
          `Failed to fetch image. Status: ${imageResponse.status}`,
        );
      }

      const arrayBuffer = await imageResponse.arrayBuffer();
      const base64Image = Buffer.from(arrayBuffer).toString("base64");
      const contentType =
        imageResponse.headers.get("content-type") || "image/jpeg";

      const imageAnalyzer = new ChatGoogleGenerativeAI({
        model: "gemini-2.5-flash",
        temperature: 0,
        maxRetries: 2,
        apiKey: process.env.GOOGLE_API_KEY,
      });

      const message = new HumanMessage({
        content: [
          {
            type: "text",
            text: `${prompt} `,
          },
          {
            type: "image_url",
            image_url: `data:${contentType};base64,${base64Image}`,
          },
        ],
      });

      const response = await imageAnalyzer.invoke([message]);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              result: response.content,
            }),
          },
        ],
      };
    } catch (error) {
      console.error("Image analysis error:", error);
      return {
        isError: true,
        content: [
          {
            type: "text",
            text:
              error.message || "Failed to analyze the image. Please try again.",
          },
        ],
      };
    }
  },
);

const main = async () => {
  const transport = new StdioServerTransport();

  await server.connect(transport);
};

main().catch((error) => {
  console.error("MCP server error", error);
  process.exit(1);
});
