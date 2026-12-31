const fs = require('fs')
const path = require('path')
/** Copies the lines of a KEY=value file into process.env. Values that are already set win. A missing file is fine. */
module.exports = (file, only) => {
  try {
    fs.readFileSync(path.join(__dirname, '..', '..', file), 'utf8').split('\n').forEach(line => {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/)
      if (m && m[2] && !process.env[m[1]] && (!only || only.has(m[1]))) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2')
    })
  } catch { /* file not there */ }
}
