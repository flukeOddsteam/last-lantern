import { spawn } from "node:child_process";

const children = ["dev:server", "dev:client"].map((script) =>
  spawn(process.execPath, [process.env.npm_execpath, "run", script], {
    stdio: "inherit",
  }),
);
function stop() {
  for (const child of children) child.kill();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
for (const child of children) {
  child.on("error", (error) => {
    console.error(error);
    process.exitCode = 1;
    stop();
  });
  child.on("exit", (code) => {
    if (code) process.exitCode = code;
    stop();
  });
}
