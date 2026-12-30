const uploads = require('../services/upload.service')
exports.image = async (req, res) => res.json({ url: await uploads.saveImage((req.body || {}).data) })
