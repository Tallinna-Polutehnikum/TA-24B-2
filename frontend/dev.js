import { createServer } from 'vite';

const ports = [5173, 4300];
const ticketHost = process.env.VITE_TICKET_HOST;
const configuredTicketBaseUrl = process.env.VITE_TICKET_BASE_URL;

for (const [index, port] of ports.entries()) {
  if (ticketHost && !configuredTicketBaseUrl) {
    process.env.VITE_TICKET_BASE_URL = `http://${ticketHost}:${port}`;
  }

  const server = await createServer({
    server: { host: '0.0.0.0', port, strictPort: true },
  });

  try {
    await server.listen();
    server.printUrls();
    if (ticketHost) {
      console.log(`Ticket links for phones: ${process.env.VITE_TICKET_BASE_URL}`);
    }
    break;
  } catch (error) {
    await server.close();

    const code = error instanceof Error && 'code' in error ? String(error.code) : '';
    if (!['EACCES', 'EADDRINUSE'].includes(code) || index === ports.length - 1) throw error;

    if (ticketHost && !configuredTicketBaseUrl) delete process.env.VITE_TICKET_BASE_URL;
    console.warn(`Port ${port} is unavailable; retrying on port ${ports[index + 1]}.`);
  }
}
