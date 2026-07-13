// Cross-platform dev-server launcher: reads the PORT env var (set by the preview
// harness when the default port is taken) and forwards it to `ng serve`, falling
// back to Angular's default port when PORT isn't set (plain local `npm start`).
const { spawn } = require('child_process');

const port = process.env.PORT || '4200';

const child = spawn('ng', ['serve', '--port', port], {
  stdio: 'inherit',
  shell: true,
});

child.on('exit', (code) => process.exit(code ?? 0));
