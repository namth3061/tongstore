/**
 * Frontend EADDRINUSE on :3010: something else is bound (old Node, duplicate PM2 app, dev server).
 * VPS: `ss -tlnp | grep ':3010'` or `sudo lsof -i :3010` → stop that PID, or `FRONTEND_PORT=3001` + nginx upstream.
 */
const isWin = process.platform === 'win32';
const backendPort = process.env.BACKEND_PORT || '8000';
const frontendPort = process.env.FRONTEND_PORT || '3010';

module.exports = {
  apps: [
    {
      name: 'tongstore-backend',
      cwd: './backend',
      script: isWin ? 'cmd.exe' : './.venv/bin/python',
      args: isWin
        ? `/c ".\\.venv\\Scripts\\python.exe -m uvicorn main:app --host 0.0.0.0 --port ${backendPort}"`
        : `-m uvicorn main:app --host 0.0.0.0 --port ${backendPort}`,
      interpreter: 'none',
      autorestart: true,
      watch: false,
      max_restarts: 10,
      env: {
        PYTHONUNBUFFERED: '1',
        NODE_ENV: 'production',
      },
    },
    {
      name: 'tongstore-celery',
      cwd: './backend',
      script: isWin ? 'cmd.exe' : './.venv/bin/python',
      // -B: nhúng Celery Beat vào worker (chạy lịch beat_schedule, vd crawl SuperAI mỗi 5').
      args: isWin
        ? '/c ".\\.venv\\Scripts\\python.exe -m celery -A celery_app.celery_app worker -B --loglevel=info --pool=solo -Q product_quantity_queue"'
        : '-m celery -A celery_app.celery_app worker -B --loglevel=info -Q product_quantity_queue -c 4',
      interpreter: 'none',
      autorestart: true,
      watch: false,
      max_restarts: 10,
      env: {
        PYTHONUNBUFFERED: '1',
        C_FORCE_ROOT: 'true',
      },
    },
    {
      name: 'tongstore-frontend',
      cwd: './frontend',
      // Spawn `node` as a real child running Next's CLI (interpreter:'none' → pm2 execs
      // it instead of require()-ing it in-process). The old `cmd.exe /c npm start` wrapper
      // left npm/node as grandchildren of cmd, which broke log capture and signal handling
      // on Windows and made the app crash-loop with empty logs. Same invocation on Linux.
      script: 'node',
      args: `node_modules/next/dist/bin/next start -p ${frontendPort}`,
      interpreter: 'none',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_restarts: 10,
      // Avoid tight restart loops if the port is still held (TIME_WAIT / slow shutdown).
      restart_delay: 4000,
      env: {
        NODE_ENV: 'production',
        PORT: frontendPort,
        // Next.js /api/* proxies to FastAPI — must be reachable from this Node process (same host on VPS).
        FASTAPI_URL: process.env.FASTAPI_URL || `http://127.0.0.1:${backendPort}`,
      },
    },
  ],
};

