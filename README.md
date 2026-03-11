# Web Terminal

A web-based terminal that lets you run shell commands from a browser.

## Deploy to Render

1. Click: https://render.com/deploy?repo=https://github.com/KatsumaAI/terminal-web
2. Or manually:
   - Create a new Web Service on Render
   - Connect this GitHub repo
   - Set build command: `npm install`
   - Set start command: `node server.js`

## Local Development

```bash
npm install
npm start
```

Open http://localhost:3000

## Security Warning

This app allows executing shell commands. Only run this locally or on a secure, private server. Do not expose to the public internet without authentication.

## Features

- Run shell commands from browser
- Real-time output
- System info display
- Works on Render.com

## API

- `GET /api/system` - System information
- `GET /api/health` - Health check
- `POST /api/exec` - Execute command
- `DELETE /api/exec/:id` - Kill process
