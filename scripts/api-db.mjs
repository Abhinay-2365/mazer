// Prepares the database file for the mock API (json-server).
// json-server writes POST/PUT/PATCH/DELETE changes back to the file it serves, so it
// serves a git-ignored copy instead of the committed seed (src/static/data/data.json).
//
//   node scripts/api-db.mjs          create .api-db/db.json from the seed if it is missing
//   node scripts/api-db.mjs --reset  overwrite it with the seed (discard API changes)
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'

const SEED = 'src/static/data/data.json'
const DB = '.api-db/db.json'
const reset = process.argv.includes('--reset')

if (reset || !existsSync(DB)) {
  mkdirSync('.api-db', { recursive: true })
  copyFileSync(SEED, DB)
  console.log(`${reset ? 'Reset' : 'Created'} ${DB} from ${SEED}`)
}
