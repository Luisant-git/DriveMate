# Production Packages Backup & Removal Instructions

## Goal
1. **First**, back up all production `SubscriptionPlan` records (packages) and their unique categories into a JSON snapshot and a runnable Prisma upsert seed file.
2. **Only after verifying the backup files are saved and non-empty**, run `remove-packages-and-master.js` to remove the packages from the database.

---

## Step 1: Backup (Read-Only)
1. Inside `DriveMate/backend`, create `backup-packages-seed.js` using `PrismaClient` (`import { PrismaClient } from '@prisma/client'`).
2. Read all records from `prisma.subscriptionPlan.findMany({ orderBy: { createdAt: 'asc' } })`.
3. Extract all unique non-empty `category` values from those records.
4. Save a raw JSON snapshot to `DriveMate/backend/prisma/packages-backup.json` containing:
   - `exportedAt`: ISO timestamp
   - `categories`: unique category names array
   - `plans`: full array of `subscriptionPlan` records
5. Generate a runnable upsert seed file `DriveMate/backend/prisma/seed-packages-backup.js` that:
   - Imports `PrismaClient` from `@prisma/client`
   - Contains the exported `plans` array directly (or loads from `./packages-backup.json`)
   - Loops through each plan and runs `prisma.subscriptionPlan.upsert({ where: { id: plan.id }, update: data, create: { id: plan.id, ...data } })`
   - Preserves all fields:
     `id`, `name`, `duration`, `price`, `description`, `isActive`, `type`, `maxDuties`, `advancePayment`, `excessAmountPerRide`, `minHours`, `extraPerHourRate`, `baseFare`, `types`, `category`
   - Disconnects Prisma cleanly in `finally`
6. Run `node backup-packages-seed.js` from `DriveMate/backend`.
7. **Verify** that both `DriveMate/backend/prisma/packages-backup.json` and `DriveMate/backend/prisma/seed-packages-backup.js` exist and contain the exported `plans` before moving to Step 2.

---

## Step 2: Stop & Wait for Confirmation Before Removing Packages
- **STOP after Step 1** and show the user the backup summary (count, categories, and file paths).
- **Do NOT run `remove-packages-and-master.js` until the user reviews the backup data and explicitly tells you to proceed.**
- Once the user confirms, run from `DriveMate/backend`:
  ```bash
  node remove-packages-and-master.js
  ```
- Do **NOT** run the seed file (`seed-packages-backup.js`) during removal.
- Do **NOT** modify `driver`, `customer`, or unrelated tables.

---

## Report Back
- Total number of `subscriptionPlan` records backed up
- Unique categories found
- File paths of the generated backup files
- Exact deletion counts printed by `remove-packages-and-master.js`

## How to Restore Later (Reference Only)
```bash
cd DriveMate/backend
node prisma/seed-packages-backup.js
```
