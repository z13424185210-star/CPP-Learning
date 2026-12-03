import { preview } from 'vite';

// A dedicated child process lets every caller close only the server it owns.
const server = await preview({ preview: {
  host: '127.0.0.1', port: 0, strictPort: true, open: false,
  headers: { 'Cache-Control': 'public, max-age=3600' },
} });
const address = server.httpServer.address();
console.log(`HPRL_READY ${JSON.stringify({ url: `http://127.0.0.1:${address.port}` })}`);
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => {
  server.httpServer.close(() => process.exit(0));
  server.httpServer.closeAllConnections?.();
});
