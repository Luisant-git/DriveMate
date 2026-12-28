import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Removes all driver subscription packages (SubscriptionPlan), their linked
 * Subscription records, and legacy Package records from the database.
 *
 * Also clears any default Package Category Master lock on the frontend
 * (in AdminPortal.tsx, DEFAULT_PACKAGE_CATEGORIES is now empty so admins can
 * add or remove any category freely).
 *
 * Usage:
 *   node remove-packages-and-master.js
 *
 * Note: To also clear previously saved categories in a browser, run in DevTools:
 *   localStorage.removeItem('admin_subscription_categories');
 */
async function main() {
  console.log('Removing all packages and package subscriptions...');

  // 1. Delete subscriptions referencing subscription plans (required due to FK constraint)
  const deletedSubscriptions = await prisma.subscription.deleteMany({});
  console.log(`Deleted subscriptions: ${deletedSubscriptions.count}`);

  // 2. Delete all subscription plans (packages)
  const deletedPlans = await prisma.subscriptionPlan.deleteMany({});
  console.log(`Deleted subscription plans (packages): ${deletedPlans.count}`);

  // 3. Delete all legacy packages table entries if any exist
  const deletedPackages = await prisma.package.deleteMany({});
  console.log(`Deleted legacy packages: ${deletedPackages.count}`);

  console.log('Done. All packages have been removed.');
  console.log(
    "If old categories still appear in the admin UI, run localStorage.removeItem('admin_subscription_categories') in the browser console."
  );
}

main()
  .catch((err) => {
    console.error('Error removing packages:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
