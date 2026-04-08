import express from "express";
import { createServer as createViteServer } from "vite";
import fs from "fs/promises";
import path from "path";
import cors from "cors";

const DATA_FILE = path.join(process.cwd(), "data.json");

async function initData() {
  try {
    await fs.access(DATA_FILE);
  } catch {
    const initialData = {
      users: [],
      courses: [
        { id: 1, name: "Introduction to Computer Science", description: "Learn the basics of programming and computer systems." },
        { id: 2, name: "Web Development Bootcamp", description: "Master HTML, CSS, and JavaScript to build modern websites." },
        { id: 3, name: "Data Science with Python", description: "Analyze data and build machine learning models." },
        { id: 4, name: "Digital Marketing Essentials", description: "Learn strategies for online growth and brand building." },
        { id: 5, name: "Graphic Design Fundamentals", description: "Master visual communication and design principles." },
        { id: 6, name: "Business Management 101", description: "Understand core business concepts and leadership." }
      ],
      registrations: [],
      contacts: []
    };
    await fs.writeFile(DATA_FILE, JSON.stringify(initialData, null, 2));
  }
}

async function getData() {
  const content = await fs.readFile(DATA_FILE, "utf-8");
  return JSON.parse(content);
}

async function saveData(data: any) {
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
}

async function startServer() {
  await initData();
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Routes
  app.post("/api/register", async (req, res) => {
    const { name, email, password } = req.body;
    const data = await getData();
    if (data.users.find((u: any) => u.email === email)) {
      return res.status(400).json({ message: "User already exists" });
    }
    const newUser = { id: Date.now(), name, email, password };
    data.users.push(newUser);
    await saveData(data);
    res.status(201).json({ message: "User registered successfully", user: { name, email } });
  });

  app.post("/api/login", async (req, res) => {
    const { email, password } = req.body;
    const data = await getData();
    const user = data.users.find((u: any) => u.email === email && u.password === password);
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    res.json({ message: "Login successful", user: { name: user.name, email: user.email } });
  });

  app.get("/api/courses", async (req, res) => {
    const data = await getData();
    res.json(data.courses);
  });

  app.post("/api/enroll", async (req, res) => {
    const { userEmail, courseId } = req.body;
    const data = await getData();
    const course = data.courses.find((c: any) => c.id === courseId);
    if (!course) return res.status(404).json({ message: "Course not found" });

    const registration = { id: Date.now(), userEmail, courseId, courseName: course.name, date: new Date().toISOString() };
    data.registrations.push(registration);
    await saveData(data);
    res.json({ message: "Enrolled successfully" });
  });

  app.post("/api/contact", async (req, res) => {
    const { name, email, message } = req.body;
    const data = await getData();
    const newContact = { id: Date.now(), name, email, message, date: new Date().toISOString() };
    data.contacts.push(newContact);
    await saveData(data);
    res.json({ message: "Message sent successfully" });
  });

  app.get("/api/admin/data", async (req, res) => {
    const data = await getData();
    res.json({
      users: data.users.map((u: any) => ({ name: u.name, email: u.email })),
      registrations: data.registrations,
      contacts: data.contacts
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
