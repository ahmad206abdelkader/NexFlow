#!/usr/bin/env node

import { spawn } from "node:child_process";
import {
  mkdtemp,
  readFile,
  rename,
  rm,
  unlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PUBLIC_APPLICATION_URL_ENV = "BETTER_AUTH_URL";
export const TRUSTED_AUTH_ORIGINS_ENV = "BETTER_AUTH_TRUSTED_ORIGINS";
export const PUBLIC_DEVELOPMENT_STATE_ENV = "NEXFLOW_PUBLIC_DEVELOPMENT_STATE";
export const DEVELOPMENT_PORT = 3000;
export const TUNNEL_TARGET = `http://127.0.0.1:${DEVELOPMENT_PORT}`;
export const TUNNEL_STARTUP_TIMEOUT_MS = 30_000;
export const CHILD_SHUTDOWN_TIMEOUT_MS = 5_000;
export const STATE_POLL_INTERVAL_MS = 50;

const npmExecutable = (platform) => (platform === "win32" ? "npm.cmd" : "npm");
const cloudflaredExecutable = (platform) =>
  platform === "win32" ? "cloudflared.exe" : "cloudflared";
const mprocsExecutable = (platform) =>
  platform === "win32" ? "mprocs.cmd" : "mprocs";

const mergeTrustedOrigins = (configuredOrigins, requiredOrigins) =>
  Array.from(
    new Set([
      ...(configuredOrigins ?? "")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
      ...requiredOrigins,
    ]),
  ).join(",");

const extractQuickTunnelUrl = (output) => {
  const match = output.match(
    /https:\/\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.trycloudflare\.com/iu,
  );

  if (!match) {
    return null;
  }

  const url = new URL(match[0]);
  if (
    url.protocol !== "https:" ||
    !url.hostname.endsWith(".trycloudflare.com")
  ) {
    return null;
  }

  return url.origin;
};

const stopChild = (child, signal, platform, killProcess) => {
  if (!child || child.exitCode !== null) {
    return;
  }

  if (platform !== "win32" && Number.isInteger(child.pid)) {
    try {
      killProcess(-child.pid, signal);
      return;
    } catch (error) {
      if (error?.code === "ESRCH") {
        return;
      }
    }
  }

  child.kill(signal);
};

const waitForChildExit = (child) =>
  child.exitCode !== null
    ? Promise.resolve(child.exitCode)
    : new Promise((resolveExit) => {
        child.once("exit", (code) => resolveExit(code ?? 1));
      });

export const stopManagedChild = async ({
  child,
  platform = process.platform,
  signal = "SIGTERM",
  killProcess = process.kill,
  timeoutMs = CHILD_SHUTDOWN_TIMEOUT_MS,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
}) => {
  if (!child || child.exitCode !== null) {
    return;
  }

  stopChild(child, signal, platform, killProcess);

  let timeout;
  const forcedStop = new Promise((resolveForcedStop) => {
    timeout = setTimer(() => {
      stopChild(child, "SIGKILL", platform, killProcess);
      resolveForcedStop();
    }, timeoutMs);
  });

  await Promise.race([waitForChildExit(child), forcedStop]);
  clearTimer(timeout);
};

export const buildPublicDevelopmentEnvironment = (environment, publicUrl) => ({
  ...environment,
  [PUBLIC_APPLICATION_URL_ENV]: publicUrl,
  [TRUSTED_AUTH_ORIGINS_ENV]: mergeTrustedOrigins(
    environment[TRUSTED_AUTH_ORIGINS_ENV],
    [publicUrl, `http://localhost:${DEVELOPMENT_PORT}`, TUNNEL_TARGET],
  ),
});

const requireStatePath = (environment) => {
  const statePath = environment[PUBLIC_DEVELOPMENT_STATE_ENV];
  if (!statePath) {
    throw new Error(
      `${PUBLIC_DEVELOPMENT_STATE_ENV} is missing. Start these processes with npm run dev:all.`,
    );
  }
  return statePath;
};

export const waitForPublicDevelopmentUrl = async ({
  statePath,
  timeoutMs = TUNNEL_STARTUP_TIMEOUT_MS,
  readState = readFile,
  setTimer = setTimeout,
  pollIntervalMs = STATE_POLL_INTERVAL_MS,
}) => {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const state = JSON.parse(await readState(statePath, "utf8"));
      const publicUrl = extractQuickTunnelUrl(state.publicUrl ?? "");
      if (publicUrl) {
        return publicUrl;
      }
    } catch (error) {
      if (error?.code !== "ENOENT" && !(error instanceof SyntaxError)) {
        throw error;
      }
    }

    await new Promise((resolvePoll) => {
      setTimer(resolvePoll, pollIntervalMs);
    });
  }

  throw new Error(
    `Cloudflare Quick Tunnel did not publish a URL within ${Math.ceil(
      timeoutMs / 1000,
    )} seconds.`,
  );
};

const writePublicDevelopmentState = async (statePath, publicUrl) => {
  const temporaryPath = `${statePath}.${process.pid}.tmp`;
  await writeFile(
    temporaryPath,
    `${JSON.stringify({ publicUrl, tunnelPid: process.pid })}\n`,
    { flag: "wx" },
  );
  await rename(temporaryPath, statePath);
};

const runManagedCommand = async ({
  command,
  args,
  environment = process.env,
  platform = process.platform,
  logger = console,
}) => {
  const child = spawn(command, args, {
    detached: platform !== "win32",
    env: environment,
    shell: false,
    stdio: "inherit",
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    await stopManagedChild({ child, platform, signal });
  };

  const handleSigint = () => void shutdown("SIGINT");
  const handleSigterm = () => void shutdown("SIGTERM");
  process.once("SIGINT", handleSigint);
  process.once("SIGTERM", handleSigterm);

  try {
    const exitCode = await waitForChildExit(child);
    if (!shuttingDown && exitCode !== 0) {
      logger.error(`${command} exited with code ${exitCode}.`);
    }
    return shuttingDown ? 0 : exitCode;
  } finally {
    process.off("SIGINT", handleSigint);
    process.off("SIGTERM", handleSigterm);
  }
};

export const runNextWorker = async ({
  environment = process.env,
  platform = process.platform,
} = {}) => {
  const statePath = requireStatePath(environment);
  const publicUrl = await waitForPublicDevelopmentUrl({ statePath });
  return runManagedCommand({
    command: npmExecutable(platform),
    args: ["run", "dev"],
    environment: buildPublicDevelopmentEnvironment(environment, publicUrl),
    platform,
  });
};

export const runInngestWorker = async ({
  environment = process.env,
  platform = process.platform,
} = {}) =>
  runManagedCommand({
    command: npmExecutable(platform),
    args: ["run", "inngest:dev"],
    environment,
    platform,
  });

export const runTunnelWorker = async ({
  environment = process.env,
  platform = process.platform,
  logger = console,
} = {}) => {
  const statePath = requireStatePath(environment);
  await unlink(statePath).catch((error) => {
    if (error?.code !== "ENOENT") {
      throw error;
    }
  });

  const tunnelProcess = spawn(
    cloudflaredExecutable(platform),
    ["tunnel", "--url", TUNNEL_TARGET],
    {
      detached: platform !== "win32",
      env: environment,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  tunnelProcess.stdout.on("data", (chunk) => process.stdout.write(chunk));
  tunnelProcess.stderr.on("data", (chunk) => process.stderr.write(chunk));

  const publicUrl = await waitForQuickTunnelUrl({
    tunnelProcess,
    timeoutMs: TUNNEL_STARTUP_TIMEOUT_MS,
    setTimer: setTimeout,
    clearTimer: clearTimeout,
  });
  await writePublicDevelopmentState(statePath, publicUrl);

  logger.log("");
  logger.log(`Cloudflare Quick Tunnel URL: ${publicUrl}`);
  logger.log(
    `Google Forms webhooks will use ${publicUrl}/api/webhooks/google-forms/{webhookId}`,
  );
  logger.log(`Forwarding ${publicUrl} to ${TUNNEL_TARGET}.`);
  logger.log("");

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    await stopManagedChild({ child: tunnelProcess, platform, signal });
  };
  const handleSigint = () => void shutdown("SIGINT");
  const handleSigterm = () => void shutdown("SIGTERM");
  process.once("SIGINT", handleSigint);
  process.once("SIGTERM", handleSigterm);

  try {
    const exitCode = await waitForChildExit(tunnelProcess);
    return shuttingDown ? 0 : exitCode;
  } finally {
    process.off("SIGINT", handleSigint);
    process.off("SIGTERM", handleSigterm);
    await unlink(statePath).catch(() => {});
  }
};

export const runMprocsDevelopment = async ({
  environment = process.env,
  platform = process.platform,
} = {}) => {
  const stateDirectory = await mkdtemp(
    resolve(tmpdir(), "nexflow-public-development-"),
  );
  const statePath = resolve(stateDirectory, "tunnel.json");
  const mprocsProcess = spawn(mprocsExecutable(platform), [], {
    env: {
      ...environment,
      [PUBLIC_DEVELOPMENT_STATE_ENV]: statePath,
    },
    shell: false,
    stdio: "inherit",
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown || mprocsProcess.exitCode !== null) {
      return;
    }
    shuttingDown = true;
    mprocsProcess.kill(signal);
  };
  const handleSigint = () => shutdown("SIGINT");
  const handleSigterm = () => shutdown("SIGTERM");
  process.once("SIGINT", handleSigint);
  process.once("SIGTERM", handleSigterm);

  try {
    return await waitForChildExit(mprocsProcess);
  } finally {
    process.off("SIGINT", handleSigint);
    process.off("SIGTERM", handleSigterm);
    await rm(stateDirectory, { force: true, recursive: true });
  }
};

const waitForQuickTunnelUrl = ({
  tunnelProcess,
  timeoutMs,
  setTimer,
  clearTimer,
}) =>
  new Promise((resolveUrl, rejectUrl) => {
    let output = "";

    const cleanup = () => {
      clearTimer(timeout);
      tunnelProcess.stdout.off("data", handleOutput);
      tunnelProcess.stderr.off("data", handleOutput);
      tunnelProcess.off("error", handleError);
      tunnelProcess.off("exit", handleExit);
    };

    const fail = (error) => {
      cleanup();
      rejectUrl(error);
    };

    const handleOutput = (chunk) => {
      output = `${output}${chunk}`.slice(-32_768);
      const publicUrl = extractQuickTunnelUrl(output);
      if (publicUrl) {
        cleanup();
        resolveUrl(publicUrl);
      }
    };

    const handleError = (error) => {
      fail(
        new Error(
          `Could not start cloudflared. Install it and ensure it is available on PATH: ${error.message}`,
          { cause: error },
        ),
      );
    };

    const handleExit = (code, signal) => {
      const detail = output.trim();
      fail(
        new Error(
          `Cloudflare Quick Tunnel exited before providing a public URL${
            signal ? ` after ${signal}` : ` with code ${code ?? 1}`
          }.${detail ? `\n${detail}` : ""}`,
        ),
      );
    };

    const timeout = setTimer(() => {
      fail(
        new Error(
          `Cloudflare Quick Tunnel did not provide a public URL within ${Math.ceil(
            timeoutMs / 1000,
          )} seconds.`,
        ),
      );
    }, timeoutMs);

    tunnelProcess.stdout.on("data", handleOutput);
    tunnelProcess.stderr.on("data", handleOutput);
    tunnelProcess.once("error", handleError);
    tunnelProcess.once("exit", handleExit);
  });

export const startPublicDevelopment = async ({
  spawnTunnelProcess = spawn,
  spawnDevelopmentProcess = spawn,
  environment = process.env,
  platform = process.platform,
  processEvents = process,
  logger = console,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  killProcess = process.kill,
  tunnelStartupTimeoutMs = TUNNEL_STARTUP_TIMEOUT_MS,
  startAllServices = false,
} = {}) => {
  let tunnelProcess;

  try {
    tunnelProcess = spawnTunnelProcess(
      cloudflaredExecutable(platform),
      ["tunnel", "--url", TUNNEL_TARGET],
      {
        env: environment,
        detached: platform !== "win32",
        shell: false,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
  } catch (error) {
    throw new Error(`Could not start cloudflared: ${error.message}`, {
      cause: error,
    });
  }

  let publicUrl;
  try {
    publicUrl = await waitForQuickTunnelUrl({
      tunnelProcess,
      timeoutMs: tunnelStartupTimeoutMs,
      setTimer,
      clearTimer,
    });
  } catch (error) {
    stopChild(tunnelProcess, "SIGTERM", platform, killProcess);
    throw error;
  }

  if (tunnelProcess.exitCode !== null) {
    throw new Error("Cloudflare Quick Tunnel exited during startup.");
  }

  logger.log("");
  logger.log("Cloudflare Quick Tunnel URL:");
  logger.log(`  ${publicUrl}`);
  logger.log("");
  logger.log(
    `Google Forms webhooks will use ${publicUrl}/api/webhooks/google-forms/{webhookId}`,
  );
  logger.log(
    `Cloudflare Quick Tunnel is forwarding ${publicUrl} to ${TUNNEL_TARGET}.`,
  );
  logger.log("");

  const developmentCommands = [
    { args: ["run", "dev"], label: "Next.js" },
    ...(startAllServices
      ? [{ args: ["run", "inngest:dev"], label: "Inngest" }]
      : []),
  ];
  const developmentProcesses = [];

  try {
    for (const command of developmentCommands) {
      const child = spawnDevelopmentProcess(
        npmExecutable(platform),
        command.args,
        {
          detached: platform !== "win32",
          env: buildPublicDevelopmentEnvironment(environment, publicUrl),
          shell: false,
          stdio: "inherit",
        },
      );
      developmentProcesses.push({ child, label: command.label });
    }
  } catch (error) {
    stopChild(tunnelProcess, "SIGTERM", platform, killProcess);
    for (const { child } of developmentProcesses) {
      stopChild(child, "SIGTERM", platform, killProcess);
    }
    throw new Error("Could not start the development services.", {
      cause: error,
    });
  }

  let shuttingDown = false;
  let finish;
  const finished = new Promise((resolveFinished) => {
    finish = resolveFinished;
  });

  const removeListeners = () => {
    processEvents.off("SIGINT", handleSigint);
    processEvents.off("SIGTERM", handleSigterm);
  };

  const shutdown = (signal = "SIGTERM", exitCode = 0) => {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;
    removeListeners();
    stopChild(tunnelProcess, signal, platform, killProcess);
    for (const { child } of developmentProcesses) {
      stopChild(child, signal, platform, killProcess);
    }
    finish(exitCode);
  };

  const handleSigint = () => shutdown("SIGINT", 0);
  const handleSigterm = () => shutdown("SIGTERM", 0);

  processEvents.once("SIGINT", handleSigint);
  processEvents.once("SIGTERM", handleSigterm);

  for (const { child, label } of developmentProcesses) {
    child.once("error", (error) => {
      logger.error(`${label} failed to start: ${error.message}`);
      shutdown("SIGTERM", 1);
    });

    child.once("exit", (code, signal) => {
      if (shuttingDown) {
        return;
      }

      if (code !== 0) {
        logger.error(
          `${label} exited unexpectedly${
            signal ? ` after ${signal}` : ` with code ${code ?? 1}`
          }.`,
        );
      }

      shutdown("SIGTERM", code ?? 1);
    });
  }

  tunnelProcess.once("error", (error) => {
    logger.error(`Cloudflare Quick Tunnel error: ${error.message}`);
    shutdown("SIGTERM", 1);
  });

  tunnelProcess.once("exit", (code, signal) => {
    if (shuttingDown) {
      return;
    }

    logger.error(
      `Cloudflare Quick Tunnel exited unexpectedly${
        signal ? ` after ${signal}` : ` with code ${code ?? 1}`
      }.`,
    );
    shutdown("SIGTERM", code ?? 1);
  });

  return {
    developmentProcesses: developmentProcesses.map(({ child }) => child),
    finished,
    publicUrl,
    shutdown,
    tunnelProcess,
  };
};

const isDirectRun =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  try {
    if (process.argv.includes("--mprocs")) {
      process.exitCode = await runMprocsDevelopment();
    } else if (process.argv.includes("--tunnel-worker")) {
      process.exitCode = await runTunnelWorker();
    } else if (process.argv.includes("--next-worker")) {
      process.exitCode = await runNextWorker();
    } else if (process.argv.includes("--inngest-worker")) {
      process.exitCode = await runInngestWorker();
    } else {
      const development = await startPublicDevelopment({
        startAllServices: process.argv.includes("--all"),
      });
      process.exitCode = await development.finished;
    }
  } catch (error) {
    console.error(
      error instanceof Error
        ? `Public development startup failed: ${error.message}`
        : "Public development startup failed.",
    );
    process.exitCode = 1;
  }
}
