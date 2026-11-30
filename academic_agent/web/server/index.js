const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { z } = require("zod");

require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const User = require("./models/User");
const Conversation = require("./models/Conversation");

const app = express();
let databaseConnection;
const port = Number(process.env.PORT || 4000);
const cookieName = "scholar_session";
const isProduction = process.env.NODE_ENV === "production";
const host = process.env.HOST || (isProduction ? "0.0.0.0" : "127.0.0.1");

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const passwordSchema = z
  .string()
  .max(128)
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must be at most 72 UTF-8 bytes.");
const registrationSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: passwordSchema.min(10),
});
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: passwordSchema.min(1),
});
const profileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(80),
    university: z.string().trim().max(120),
    program: z.string().trim().max(120),
    yearOfStudy: z.string().trim().max(40),
    interests: z.string().trim().max(500),
  })
  .strict();
const messageSchema = z.object({ message: z.string().trim().min(1).max(4000) });

function parseBody(schema, body, res) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request." });
    return null;
  }
  return parsed.data;
}

function toPublicUser(user) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    profile: user.profile,
    createdAt: user.createdAt,
  };
}

function setSessionCookie(res, user) {
  const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: "7d",
    issuer: "scholar-web",
    audience: "scholar-browser",
  });
  res.cookie(cookieName, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

async function getSessionUser(req) {
  const token = req.cookies[cookieName];
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "scholar-web",
      audience: "scholar-browser",
    });
  } catch {
    return null;
  }
  return User.findById(payload.sub);
}

const requireAuth = asyncRoute(async (req, res, next) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Your session is no longer valid." });
  req.user = user;
  return next();
});

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api", ensureDatabaseConnection);

app.post(
  "/api/auth/register",
  authLimiter,
  asyncRoute(async (req, res) => {
    const input = parseBody(registrationSchema, req.body, res);
    if (!input) return;
    const email = input.email.toLowerCase();
    if (await User.exists({ email })) {
      return res.status(409).json({ error: "An account with that email already exists." });
    }
    const user = await User.create({
      fullName: input.fullName,
      email,
      passwordHash: await bcrypt.hash(input.password, 12),
    });
    setSessionCookie(res, user);
    return res.status(201).json({ user: toPublicUser(user) });
  }),
);

app.post(
  "/api/auth/login",
  authLimiter,
  asyncRoute(async (req, res) => {
    const input = parseBody(loginSchema, req.body, res);
    if (!input) return;
    const user = await User.findOne({ email: input.email.toLowerCase() }).select("+passwordHash");
    const valid = user && (await bcrypt.compare(input.password, user.passwordHash));
    if (!valid) return res.status(401).json({ error: "Email or password is incorrect." });
    setSessionCookie(res, user);
    return res.json({ user: toPublicUser(user) });
  }),
);

app.post("/api/auth/logout", (_req, res) => {
  res.clearCookie(cookieName, { httpOnly: true, secure: isProduction, sameSite: "lax", path: "/" });
  res.status(204).end();
});

app.get(
  "/api/auth/me",
  asyncRoute(async (req, res) => {
    const user = await getSessionUser(req);
    return res.json({ user: user ? toPublicUser(user) : null });
  }),
);

app.patch(
  "/api/profile",
  requireAuth,
  asyncRoute(async (req, res) => {
    const input = parseBody(profileSchema, req.body, res);
    if (!input) return;
    req.user.fullName = input.fullName;
    req.user.profile = {
      university: input.university,
      program: input.program,
      yearOfStudy: input.yearOfStudy,
      interests: input.interests,
    };
    await req.user.save();
    return res.json({ user: toPublicUser(req.user) });
  }),
);

app.get(
  "/api/dashboard",
  requireAuth,
  asyncRoute(async (req, res) => {
    const [conversationCount, messageCount, recentConversations] = await Promise.all([
      Conversation.countDocuments({ user: req.user._id }),
      Conversation.aggregate([
        { $match: { user: req.user._id } },
        { $project: { count: { $size: "$messages" } } },
        { $group: { _id: null, total: { $sum: "$count" } } },
      ]),
      Conversation.find({ user: req.user._id })
        .sort({ updatedAt: -1 })
        .limit(5)
        .select("title messages updatedAt"),
    ]);
    return res.json({
      stats: {
        conversations: conversationCount,
        messages: messageCount[0]?.total || 0,
        profileComplete: Boolean(
          req.user.profile?.university && req.user.profile?.program && req.user.profile?.yearOfStudy,
        ),
      },
      recentConversations: recentConversations.map((conversation) => ({
        id: conversation._id.toString(),
        title: conversation.title,
        updatedAt: conversation.updatedAt,
        lastMessage: conversation.messages.at(-1)?.content.slice(0, 120) || "",
      })),
    });
  }),
);

app.get(
  "/api/chats",
  requireAuth,
  asyncRoute(async (req, res) => {
    const conversations = await Conversation.find({ user: req.user._id })
      .sort({ updatedAt: -1 })
      .limit(50)
      .select("title messages updatedAt");
    return res.json({
      conversations: conversations.map((conversation) => ({
        id: conversation._id.toString(),
        title: conversation.title,
        updatedAt: conversation.updatedAt,
        lastMessage: conversation.messages.at(-1)?.content.slice(0, 120) || "",
      })),
    });
  }),
);

async function askAi(user, message, history) {
  const serviceHostPort = process.env.AI_SERVICE_HOSTPORT;
  const serviceUrl =
    process.env.AI_SERVICE_URL ||
    (serviceHostPort ? `http://${serviceHostPort}` : "http://127.0.0.1:8000");
  const serviceToken = process.env.AI_SERVICE_TOKEN;
  if (!serviceToken) {
    const error = new Error("AI_SERVICE_TOKEN is not configured on the API server.");
    error.status = 503;
    throw error;
  }
  let response;
  try {
    response = await fetch(`${serviceUrl}/chat`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-ai-service-token": serviceToken },
      body: JSON.stringify({
        user_id: user._id.toString(),
        message,
        history,
        profile: {
          fullName: user.fullName,
          university: user.profile?.university || "",
          program: user.profile?.program || "",
          yearOfStudy: user.profile?.yearOfStudy || "",
          interests: user.profile?.interests || "",
        },
      }),
      signal: AbortSignal.timeout(180000),
    });
  } catch (error) {
    console.error("AI service request failed:", error.message);
    error.status = 502;
    error.message = "The AI service could not be reached. Please try again.";
    throw error;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("AI service returned an error:", response.status, data.detail || "Unknown error");
    const error = new Error(
      response.status === 503
        ? "The AI service is not configured yet."
        : "The AI assistant could not complete this request.",
    );
    error.status = response.status === 503 ? 503 : 502;
    throw error;
  }
  if (typeof data.answer !== "string" || !data.answer.trim()) {
    const error = new Error("The AI service returned an invalid response.");
    error.status = 502;
    throw error;
  }
  return data;
}

app.post(
  "/api/chats",
  requireAuth,
  chatLimiter,
  asyncRoute(async (req, res) => {
    const input = parseBody(messageSchema, req.body, res);
    if (!input) return;
    const result = await askAi(req.user, input.message, []);
    const conversation = await Conversation.create({
      user: req.user._id,
      title: input.message.slice(0, 64),
      messages: [
        { role: "student", content: input.message },
        { role: "assistant", content: result.answer },
      ],
    });
    return res.status(201).json({
      conversation: {
        id: conversation._id.toString(),
        title: conversation.title,
        messages: conversation.messages,
        updatedAt: conversation.updatedAt,
      },
      metadata: { toolsUsed: result.tools_used, sources: result.sources },
    });
  }),
);

app.get(
  "/api/chats/:id",
  requireAuth,
  asyncRoute(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "Conversation not found." });
    }
    const conversation = await Conversation.findOne({ _id: req.params.id, user: req.user._id });
    if (!conversation) return res.status(404).json({ error: "Conversation not found." });
    return res.json({
      conversation: {
        id: conversation._id.toString(),
        title: conversation.title,
        messages: conversation.messages,
        updatedAt: conversation.updatedAt,
      },
    });
  }),
);

app.post(
  "/api/chats/:id/messages",
  requireAuth,
  chatLimiter,
  asyncRoute(async (req, res) => {
    const input = parseBody(messageSchema, req.body, res);
    if (!input) return;
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "Conversation not found." });
    }
    const conversation = await Conversation.findOne({ _id: req.params.id, user: req.user._id });
    if (!conversation) return res.status(404).json({ error: "Conversation not found." });
    const history = conversation.messages.slice(-24).map(({ role, content }) => ({ role, content }));
    const result = await askAi(req.user, input.message, history);
    conversation.messages.push(
      { role: "student", content: input.message },
      { role: "assistant", content: result.answer },
    );
    if (conversation.messages.length > 200) conversation.messages.splice(0, conversation.messages.length - 200);
    await conversation.save();
    return res.json({
      conversation: {
        id: conversation._id.toString(),
        title: conversation.title,
        messages: conversation.messages,
        updatedAt: conversation.updatedAt,
      },
      metadata: { toolsUsed: result.tools_used, sources: result.sources },
    });
  }),
);

const clientBuild = path.resolve(__dirname, "../client/dist");
app.use("/api", (_req, res) => res.status(404).json({ error: "API endpoint not found." }));
if (require("fs").existsSync(clientBuild)) {
  app.use(express.static(clientBuild));
  app.get("*", (_req, res) => res.sendFile(path.join(clientBuild, "index.html")));
}

app.use((err, _req, res, _next) => {
  if (res.headersSent) return;
  if (err.name === "ValidationError") {
    return res.status(400).json({ error: "Please check the submitted information." });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: "An account with that email already exists." });
  }
  console.error("API request failed:", err.message);
  return res.status(err.status || 500).json({
    error: err.status ? err.message : "Something went wrong. Please try again.",
  });
});

async function start() {
  await connectToDatabase();
  app.listen(port, host, () => console.log(`Scholar API listening on http://${host}:${port}`));
}

async function ensureDatabaseConnection(_req, _res, next) {
  try {
    await connectToDatabase();
    next();
  } catch (error) {
    next(error);
  }
}

async function connectToDatabase() {
  const required = ["MONGODB_URI", "JWT_SECRET", "AI_SERVICE_TOKEN"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    const error = new Error(`Missing required environment variables: ${missing.join(", ")}`);
    error.status = 503;
    throw error;
  }
  if (process.env.JWT_SECRET.length < 32 || process.env.AI_SERVICE_TOKEN.length < 32) {
    const error = new Error("JWT_SECRET and AI_SERVICE_TOKEN must each be at least 32 characters.");
    error.status = 503;
    throw error;
  }
  validateMongoUri(process.env.MONGODB_URI);
  if (mongoose.connection.readyState === 1) return;
  if (
    !databaseConnection ||
    mongoose.connection.readyState === 0 ||
    mongoose.connection.readyState === 3
  ) {
    databaseConnection = mongoose
      .connect(process.env.MONGODB_URI, {
        dbName: process.env.MONGODB_DATABASE || "academic_ai",
      })
      .catch((error) => {
        databaseConnection = undefined;
        throw error;
      });
  }
  await databaseConnection;
}

function validateMongoUri(uri) {
  if (/<[^>]*>|placeholder|cluster-host/i.test(uri)) {
    throw new Error("MONGODB_URI still contains a placeholder host. Set the actual MongoDB host in .env.");
  }
  const scheme = uri.startsWith("mongodb+srv://")
    ? "mongodb+srv://"
    : uri.startsWith("mongodb://")
      ? "mongodb://"
      : null;
  if (!scheme) {
    throw new Error("MONGODB_URI must be a valid MongoDB connection string.");
  }
  const authority = uri.slice(scheme.length).split(/[/?#]/, 1)[0];
  const host = authority.slice(authority.lastIndexOf("@") + 1);
  if (!host) {
    throw new Error("MONGODB_URI must include a MongoDB host.");
  }
  if (/placeholder|cluster-host/i.test(host)) {
    throw new Error("MONGODB_URI still contains a placeholder host. Set the actual MongoDB host in .env.");
  }
}

if (require.main === module) {
  start().catch((error) => {
    console.error("Could not start the API:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, validateMongoUri };
