const express = require('express');
const { spawn } = require('child_process');
const http = require('http');
const { Server } = require('socket.io');
const os = require('os');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Store active processes
const processes = {};

// Serve static files
app.use(express.static('public'));
app.use(express.json());

// API: Get system info
app.get('/api/system', (req, res) => {
  res.json({
    hostname: os.hostname(),
    platform: os.platform(),
    arch: os.arch(),
    cpus: os.cpus().length,
    totalMemory: Math.round(os.totalmem() / 1024 / 1024 / 1024) + ' GB',
    uptime: os.uptime(),
    type: 'simple-shell'
  });
});

// API: Execute command
app.post('/api/exec', (req, res) => {
  const { command, cwd } = req.body;
  
  if (!command) {
    return res.status(400).json({ error: 'No command provided' });
  }
  
  const processId = Date.now().toString();
  const shell = process.platform === 'win32' ? 'powershell.exe' : '/bin/bash';
  const shellArgs = process.platform === 'win32' ? ['-Command', command] : ['-c', command];
  
  try {
    const proc = spawn(shell, shellArgs, {
      cwd: cwd || process.env.HOME || '/',
      env: process.env
    });
    
    let output = '';
    let errorOutput = '';
    
    proc.stdout.on('data', (data) => {
      output += data.toString();
      if (processes[processId]) {
        processes[processId].socket.emit('terminal-data', data.toString());
      }
    });
    
    proc.stderr.on('data', (data) => {
      errorOutput += data.toString();
      if (processes[processId]) {
        processes[processId].socket.emit('terminal-data', '\x1b[31m' + data.toString() + '\x1b[0m');
      }
    });
    
    proc.on('close', (code) => {
      if (processes[processId]) {
        processes[processId].socket.emit('terminal-data', `\r\n\x1b[32mProcess exited with code ${code}\x1b[0m\r\n`);
        delete processes[processId];
      }
    });
    
    processes[processId] = { proc, socket: null };
    
    res.json({ processId, output: '' });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API: Kill process
app.delete('/api/exec/:processId', (req, res) => {
  const { processId } = req.params;
  if (processes[processId]) {
    processes[processId].proc.kill();
    delete processes[processId];
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Process not found' });
  }
});

// API: Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', type: 'simple-shell' });
});

server.listen(PORT, () => {
  console.log(`Terminal web app running on port ${PORT}`);
  console.log('Note: Using simple shell execution (no persistent PTY)');
});
