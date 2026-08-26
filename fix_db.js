import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const targetFile = path.join(__dirname, 'src', 'data', 'ffxivDatabase.ts');

try {
  let content = fs.readFileSync(targetFile, 'utf8');
  
  const lastValidEntryIdx = content.lastIndexOf('  },');
  if (lastValidEntryIdx !== -1) {
    const cleanPrefix = content.substring(0, lastValidEntryIdx + 4);
    const validEnding = `
];

export const FFXIV_DATABASE: FFXIVItem[] = RAW_CATALOG as FFXIVItem[];

export const INITIAL_DEFAULT_INVENTORY: InventorySlot[] = FFXIV_DATABASE.slice(0, 36).map((item, idx) => ({
  id: \`inv-init-\${idx + 1}\`,
  itemId: item.id,
  item,
  quantity: item.stackSize > 1 ? Math.min(item.stackSize, (idx % 5 + 1) * 3) : 1,
  isHQ: item.canBeHQ && idx % 3 === 0,
  location: (['inventory_1', 'inventory_2', 'saddlebag', 'retainer_1'] as StorageLocation[])[idx % 4],
  lastUpdated: new Date().toISOString(),
}));
`;
    fs.writeFileSync(targetFile, cleanPrefix + validEnding, 'utf8');
    console.log('\n========================================');
    console.log(' SUCCESS: Database file cleaned and fixed!');
    console.log('========================================\n');
  } else {
    console.error('Could not locate end of catalog array.');
  }
} catch (err) {
  console.error('Error repairing file:', err.message);
}
