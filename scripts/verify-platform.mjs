import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export function verificationSteps(platform = process.platform) {
  return [
    { command: 'pnpm', args: ['run', 'audit'] },
    { command: 'pnpm', args: ['run', 'quality:check'] },
    { command: 'pnpm', args: ['run', 'build'], env: { VITE_BASE: '/secure-t/' } },
    { command: platform === 'win32' ? 'python' : 'python3', args: ['scripts/unify_platform.py'] },
  ];
}

export function runVerification({ platform = process.platform, env = process.env, spawn = spawnSync } = {}) {
  for (const step of verificationSteps(platform)) {
    const result = spawn(step.command, step.args, {
      stdio: 'inherit',
      env: { ...env, ...step.env },
      // Windows pnpm is normally a .cmd shim. All arguments here are fixed.
      shell: platform === 'win32' && step.command === 'pnpm',
    });
    if (result.error) {
      console.error('Verification could not start:', step.command, result.error.message);
      return 1;
    }
    if (result.status !== 0) return result.status ?? 1;
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = runVerification();
}
