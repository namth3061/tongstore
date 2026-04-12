const isWin = process.platform === 'win32';
const backendPort = process.env.BACKEND_PORT || '8000';
const frontendPort = process.env.FRONTEND_PORT || '3000';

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
      args: isWin
        ? '/c ".\\.venv\\Scripts\\python.exe -m celery -A celery_app.celery_app worker --loglevel=info --pool=solo -Q product_quantity_queue"'
        : '-m celery -A celery_app.celery_app worker --loglevel=info -Q product_quantity_queue -c 4',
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
      script: isWin ? 'cmd.exe' : 'npm',
      args: isWin
        ? `/c "npm start -- -p ${frontendPort}"`
        : `start -- -p ${frontendPort}`,
      interpreter: 'none',
      autorestart: true,
      watch: false,
      max_restarts: 10,
      env: {
        NODE_ENV: 'production',
        // Next.js API routes proxy to FastAPI; must be reachable from this Node process (not the browser).
        FASTAPI_URL: process.env.FASTAPI_URL || `http://127.0.0.1:${backendPort}`,
      },
    },
  ],
};

