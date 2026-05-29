/* eslint-disable no-console */
// Seed a demo account so you can explore the dashboard immediately.
//   Email:    demo@cronmonitor.dev
//   Password: demopassword
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const { randomBytes } = require("crypto");

const prisma = new PrismaClient();

function token() {
  return randomBytes(8).toString("hex");
}

function hoursAgo(h) {
  return new Date(Date.now() - h * 60 * 60 * 1000);
}

async function main() {
  const passwordHash = await bcrypt.hash("demopassword", 12);
  const user = await prisma.user.upsert({
    where: { email: "demo@cronmonitor.dev" },
    update: {},
    create: { email: "demo@cronmonitor.dev", name: "Demo", passwordHash },
  });

  // Clean previous demo monitors so reseeding stays idempotent.
  await prisma.monitor.deleteMany({ where: { userId: user.id } });

  // 1) Healthy daily backup — pinged 2h ago.
  const backup = await prisma.monitor.create({
    data: {
      name: "Nightly database backup",
      token: token(),
      intervalHours: 24,
      graceMins: 15,
      status: "healthy",
      lastPingAt: hoursAgo(2),
      lastDurationMs: 4200,
      userId: user.id,
    },
  });
  await prisma.ping.createMany({
    data: [0, 1, 2, 3, 4].map((d) => ({
      monitorId: backup.id,
      receivedAt: hoursAgo(2 + d * 24),
      durationMs: 4000 + d * 120,
    })),
  });

  // 2) Down hourly sync — last ping 6h ago.
  const sync = await prisma.monitor.create({
    data: {
      name: "Hourly inventory sync",
      token: token(),
      intervalHours: 1,
      graceMins: 10,
      status: "down",
      lastPingAt: hoursAgo(6),
      lastDurationMs: 880,
      userId: user.id,
    },
  });
  await prisma.ping.create({
    data: { monitorId: sync.id, receivedAt: hoursAgo(6), durationMs: 880 },
  });

  // 3) Brand new monitor — never pinged.
  await prisma.monitor.create({
    data: {
      name: "Weekly digest email",
      token: token(),
      intervalHours: 168,
      graceMins: 60,
      status: "waiting",
      userId: user.id,
    },
  });

  console.log("Seeded demo account → demo@cronmonitor.dev / demopassword");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
