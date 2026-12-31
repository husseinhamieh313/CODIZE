const { demoMode } = require('../config/env')
/** The one place that decides where data lives. Both stores offer exactly the same functions. */
module.exports = demoMode ? require('../demo/store') : require('./mongo')
