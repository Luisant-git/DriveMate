import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const prisma = new PrismaClient();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const prismaDir = path.join(__dirname, 'prisma');
const backupJsonPath = path.join(prismaDir, 'packages-backup.json');
const seedFilePath = path.join(prismaDir, 'seed-packages-backup.js');

const preservedFields = [
  'id',
  'name',
  'duration',
  'price',
  'description',
  'isActive',
  'type',
  'maxDuties',
  'advancePayment',
  'excessAmountPerRide',
  'minHours',
  'extraPerHourRate',
  'baseFare',
  'types',
  'category',
];

function buildSeedFile(plans) {
  const plansJson = JSON.stringify(plans, null, 2);
  return `import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const plans = ${plansJson};

const preservedFields = ${JSON.stringify(preservedFields)};

async function main() {
  let count = 0;
  for (const plan of plans) {
    const data = {};
    for (const field of preservedFields) {
      if (field !== 'id' && plan[field] !== undefined) {
        data[field] = plan[field];
      }
    }

    await prisma.subscriptionPlan.upsert({
      where: { id: plan.id },
      update: data,
      create: { id: plan.id, ...data },
    });
    count += 1;
  }
  console.log(\`Restored \${count} subscription plans.\`);
}

main()
  .catch((error) => {
    console.error('Failed to restore subscription plans:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
`;
}

async function main() {
  const plans = await prisma.subscriptionPlan.findMany({
    orderBy: { createdAt: 'asc' },
  });

  const categories = [
    ...new Set(
      plans
        .map((plan) => plan.category)
        .filter((category) => typeof category === 'string' && category.trim() !== '')
    ),
  ];

  const snapshot = {
    exportedAt: new Date().toISOString(),
    categories,
    plans,
  };

  fs.mkdirSync(prismaDir, { recursive: true });
  fs.writeFileSync(backupJsonPath, JSON.stringify(snapshot, null, 2), 'utf8');
  fs.writeFileSync(seedFilePath, buildSeedFile(plans), 'utf8');

  console.log('Backup complete.');
  console.log('Plans backed up:', plans.length);
  console.log('Categories:', categories.join(', '));
  console.log('Snapshot:', backupJsonPath);
  console.log('Seed file:', seedFilePath);
}

main()
  .catch((error) => {
    console.error('Backup failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
