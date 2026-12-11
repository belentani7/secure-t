import { createApp } from "./server/app.ts";

const port = Number(process.env.PORT || 3000);

const seedAdmin =
  process.env.SECURE_T_ADMIN_EMAIL && process.env.SECURE_T_ADMIN_PASSWORD
    ? {
        email: process.env.SECURE_T_ADMIN_EMAIL,
        password: process.env.SECURE_T_ADMIN_PASSWORD,
        name: process.env.SECURE_T_ADMIN_NAME || "Administrador",
      }
    : undefined;

const { server } = createApp({ seedAdmin });

server.listen(port, () => {
  console.log(`secure T server running on http://localhost:${port}/`);
});
