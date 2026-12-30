import prisma from '../config/database.js';

let tableEnsured = false;

const ensureTopBannerTable = async () => {
  if (tableEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS top_banner_settings (
      id TEXT PRIMARY KEY,
      messages JSONB NOT NULL DEFAULT '[]'::jsonb,
      "isActive" BOOLEAN NOT NULL DEFAULT FALSE,
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(`
    INSERT INTO top_banner_settings (id, messages, "isActive")
    VALUES ('default', '[]'::jsonb, FALSE)
    ON CONFLICT (id) DO NOTHING
  `);
  tableEnsured = true;
};

const fetchBanner = async () => {
  await ensureTopBannerTable();
  const rows = await prisma.$queryRawUnsafe(
    `SELECT id, messages, "isActive", "updatedAt" FROM top_banner_settings WHERE id = 'default' LIMIT 1`
  );
  const row = rows[0] || {
    id: 'default',
    messages: [],
    isActive: false,
  };
  return {
    ...row,
    messages: Array.isArray(row.messages) ? row.messages : [],
  };
};

export const getTopBanner = async (req, res) => {
  try {
    const banner = await fetchBanner();
    res.json({ success: true, banner });
  } catch (error) {
    console.error('[TopBanner] Get error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const updateTopBanner = async (req, res) => {
  try {
    await ensureTopBannerTable();
    const { messages, isActive = true } = req.body;
    const cleanMessages = Array.isArray(messages)
      ? messages.map((m) => String(m || '').trim()).filter(Boolean)
      : [];

    await prisma.$executeRawUnsafe(
      `INSERT INTO top_banner_settings (id, messages, "isActive", "updatedAt")
       VALUES ('default', $1::jsonb, $2, NOW())
       ON CONFLICT (id) DO UPDATE SET
         messages = EXCLUDED.messages,
         "isActive" = EXCLUDED."isActive",
         "updatedAt" = NOW()`,
      JSON.stringify(cleanMessages),
      Boolean(isActive)
    );

    const banner = await fetchBanner();
    res.json({ success: true, banner });
  } catch (error) {
    console.error('[TopBanner] Update error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};
