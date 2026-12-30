/** Invisible to people and screen readers. Scripts that fill every field fill this one too, and are refused. */
export const Honeypot = () => (
  <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
    <label>Leave this empty<input name="hp_field" type="text" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" /></label>
  </div>
)
