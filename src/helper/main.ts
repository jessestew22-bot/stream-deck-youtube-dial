import { createHelperServer } from "./server";

const port = Number(process.env.YOUTUBE_DIAL_BRIDGE_PORT ?? 43871);

createHelperServer({ port })
  .then((server) => {
    process.stdout.write(`youtube-dial-helper listening on ${server.port}\n`);
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
