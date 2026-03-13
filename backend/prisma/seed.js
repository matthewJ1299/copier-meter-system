import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { SEED_ROLES } from '../src/constants/permissions.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Seed AppRole for each legacy role (upsert by name)
  const roleNameToId = {};
  for (const { name, permissions } of SEED_ROLES) {
    const row = await prisma.appRole.upsert({
      where: { name },
      update: { permissions },
      create: { name, permissions },
    });
    roleNameToId[name] = row.id;
  }
  console.log('Created/updated roles:', Object.keys(roleNameToId).join(', '));

  const upsertUser = async (email, password, name, roleName, branch = null, extra = {}) => {
    const roleId = roleNameToId[roleName];
    if (!roleId) throw new Error(`Unknown role: ${roleName}`);
    const passwordHash = await bcrypt.hash(password, 12);
    return prisma.user.upsert({
      where: { email },
      update: { passwordHash, name, roleId, branch, ...extra },
      create: {
        email,
        passwordHash,
        name,
        roleId,
        branch,
        ...extra,
      },
    });
  };

  await upsertUser('admin@example.com', 'admin123', 'System Admin', 'admin');
  console.log('Created admin user: admin@example.com');

  await upsertUser('management@example.com', 'management123', 'Management User', 'management');
  console.log('Created management user: management@example.com');

  await upsertUser('user@example.com', 'user123', 'Regular User', 'user');
  console.log('Created regular user: user@example.com');

  await upsertUser('meter@example.com', 'meter123', 'Meter User', 'meter_user', 'JHB');
  console.log('Created meter user: meter@example.com');

  await upsertUser('sales@example.com', 'sales123', 'Sales Agent', 'sales_agent', 'JHB');
  console.log('Created sales agent: sales@example.com');

  await upsertUser('capturer@example.com', 'capturer123', 'Capturer', 'capturer', 'JHB');
  console.log('Created capturer: capturer@example.com');

  const admin = await prisma.user.findUnique({ where: { email: 'admin@example.com' } });
  if (!admin) throw new Error('Admin user not found after seed');

  // Create sample customers (find or create by name)
  const customerNames = [
    'Reception Area Copier',
    'Finance Department',
    'HR Department',
    'Marketing Department',
    'IT Department',
    'Sales Floor - East',
    'Sales Floor - West',
    'Warehouse Office',
    'Executive Suite',
    'Legal Department',
  ];
  const customerMap = {};
  for (const name of customerNames) {
    let customer = await prisma.customer.findFirst({ where: { name, branch: 'JHB' } });
    if (!customer) {
      customer = await prisma.customer.create({ data: { name, branch: 'JHB' } });
    }
    customerMap[name] = customer.id;
  }
  console.log('Created/verified customers');

  // Create sample machines (no makes/models - add via Admin Tools → Machine Configuration)
  const machines = [
    { machineSerialNumber: 'CPR-001', customerName: 'Reception Area Copier', contractReference: 'CTR-2024-001', monoEnabled: true, colourEnabled: true, scanEnabled: true },
    { machineSerialNumber: 'CPR-002', customerName: 'Finance Department', contractReference: 'CTR-2024-001', monoEnabled: true, colourEnabled: true, scanEnabled: true },
    { machineSerialNumber: 'CPR-003', customerName: 'HR Department', contractReference: 'CTR-2024-002', monoEnabled: true, colourEnabled: false, scanEnabled: false },
    { machineSerialNumber: 'CPR-004', customerName: 'Marketing Department', contractReference: 'CTR-2024-003', monoEnabled: true, colourEnabled: true, scanEnabled: true },
    { machineSerialNumber: 'CPR-005', customerName: 'IT Department', contractReference: 'CTR-2024-002', monoEnabled: true, colourEnabled: true, scanEnabled: false },
    { machineSerialNumber: 'CPR-006', customerName: 'Sales Floor - East', contractReference: 'CTR-2024-004', monoEnabled: true, colourEnabled: true, scanEnabled: true },
    { machineSerialNumber: 'CPR-007', customerName: 'Sales Floor - West', contractReference: 'CTR-2024-004', monoEnabled: true, colourEnabled: true, scanEnabled: true },
    { machineSerialNumber: 'CPR-008', customerName: 'Warehouse Office', contractReference: 'CTR-2024-005', monoEnabled: true, colourEnabled: false, scanEnabled: false },
    { machineSerialNumber: 'CPR-009', customerName: 'Executive Suite', contractReference: 'CTR-2024-006', monoEnabled: true, colourEnabled: true, scanEnabled: true },
    { machineSerialNumber: 'CPR-010', customerName: 'Legal Department', contractReference: 'CTR-2024-007', monoEnabled: true, colourEnabled: true, scanEnabled: true },
  ];

  for (const m of machines) {
    const { customerName, ...rest } = m;
    const machineData = { ...rest, customerId: customerMap[customerName] || null };
    const machine = await prisma.machine.upsert({
      where: { machineSerialNumber: machineData.machineSerialNumber },
      update: machineData,
      create: machineData,
    });
    console.log('Created machine:', machine.machineSerialNumber);
  }

  // Create some historical readings for last month
  const now = new Date();
  const lastMonth = now.getMonth() === 0 ? 12 : now.getMonth();
  const lastMonthYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();

  const allMachines = await prisma.machine.findMany();

  for (const machine of allMachines) {
    const reading = {
      machineId: machine.id,
      year: lastMonthYear,
      month: lastMonth,
      monoReading: machine.monoEnabled ? Math.floor(Math.random() * 50000) + 10000 : null,
      colourReading: machine.colourEnabled ? Math.floor(Math.random() * 20000) + 5000 : null,
      scanReading: machine.scanEnabled ? Math.floor(Math.random() * 10000) + 1000 : null,
        monoUsage: machine.monoEnabled ? Math.floor(Math.random() * 3000) + 500 : null,
        colourUsage: machine.colourEnabled ? Math.floor(Math.random() * 1500) + 200 : null,
        scanUsage: machine.scanEnabled ? Math.floor(Math.random() * 800) + 100 : null,
        capturedBy: admin.id,
    };

    await prisma.reading.upsert({
      where: {
        machineId_year_month: {
          machineId: machine.id,
          year: lastMonthYear,
          month: lastMonth,
        },
      },
      update: reading,
      create: reading,
    });
  }

  console.log('Created historical readings for last month');
  console.log('(Add makes/models via Admin Tools → Machine Configuration)');
  console.log('Seeding completed!');
  if (process.env.NODE_ENV === 'development' && process.env.SHOW_SEED_CREDENTIALS === '1') {
    console.log('Demo users: see README or .env.example for test accounts.');
  }
}

main()
  .catch((e) => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
