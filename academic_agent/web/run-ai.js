const { spawn } = require("node:child_process");
const { existsSync } = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");
const virtualenvPython =
  process.platform === "win32"
    ? path.join(projectRoot, ".venv", "Scripts", "python.exe")
    : path.join(projectRoot, ".venv", "bin", "python");
const python = process.env.PYTHON || (existsSync(virtualenvPython) ? virtualenvPython : "python");
const child = spawn(
  python,
  ["-m", "uvicorn", "ai_service:app", "--reload", "--host", "127.0.0.1", "--port", "8000"],
  { cwd: projectRoot, stdio: "inherit", windowsHide: true },
);

child.on("error", (error) => {
  console.error("Could not start the Python AI service:", error.message);
  process.exitCode = 1;
});
child.on("exit", (code) => {
  process.exitCode = code || 0;
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
