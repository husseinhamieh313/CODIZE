/** One line of visitor text: control characters and line breaks removed, length limited. */
exports.line = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim().slice(0, n)
/** Multi-line visitor text: keeps line breaks, removes other control characters. */
exports.block = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, '').trim().slice(0, n)
/** Exactly one plain address. Rejects "a@b.co?bcc=..." and "a@b.co,c@d.co", which would add hidden recipients to replies. */
exports.isEmail = v => /^[a-z0-9._+'-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i.test(v)
