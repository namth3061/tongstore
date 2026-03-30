const isWin = process.platform === 'win32';

module.exports = {
  apps: [
    {
      name: 'tongstore-backend',
      cwd: './backend',
      script: isWin ? 'cmd.exe' : './.venv/bin/python',
      args: isWin
        ? '/c ".\\.venv\\Scripts\\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000"'
        : '-m uvicorn main:app --host 0.0.0.0 --port 8000',
      interpreter: 'none',
      autorestart: true,
      watch: false,
      max_restarts: 10,
      env: {
        PYTHONUNBUFFERED: '1',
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
      },
    },
    {
      name: "tongstore-frontend",
      script: "cmd.exe",
      args: "/c pnpm run dev -p 3033",
      cwd: "D:/tongstore/frontend",
    },
  ],
};

