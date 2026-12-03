import { useState } from 'react'
import Modal from './Modal'
import Facade from './Facade'
import { DEFAULT_PRESET, PRESETS, VISIBILITY, isValidSlug, slugify } from '../lib'

/** Create a museum, or change an existing one's name and visibility (colors live in Customize). */
export default function MuseumForm({ mode, initial, onSubmit, onDelete, onClose }) {
  const isCreate = mode === 'create'
  const [name, setName] = useState(initial?.name || '')
  const [slug, setSlug] = useState(initial?.slug || '')
  const [slugTouched, setSlugTouched] = useState(false)
  const [preset, setPreset] = useState(DEFAULT_PRESET)
  const [visibility, setVisibility] = useState(initial?.visibility || 'public')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [confirmDel, setConfirmDel] = useState(false)

  function onName(v) {
    setName(v)
    if (isCreate && !slugTouched) setSlug(slugify(v))
  }

  async function submit(e) {
    e.preventDefault()
    if (!name.trim()) return setErr('Give your museum a name.')
    if (isCreate && !isValidSlug(slug)) return setErr('The link can only use lowercase letters, numbers and dashes (at least 2 characters).')
    setBusy(true)
    setErr('')
    try {
      await onSubmit(isCreate
        ? { name: name.trim(), slug, visibility, colors: PRESETS[preset].colors }
        : { name: name.trim(), visibility })
    } catch (ex) {
      setErr(ex.message || 'Something went wrong.')
      setBusy(false)
    }
  }

  async function del() {
    if (!confirmDel) return setConfirmDel(true)
    setBusy(true)
    try {
      await onDelete()
    } catch (ex) {
      setErr(ex.message || 'Could not delete.')
      setBusy(false)
    }
  }

  return (
    <Modal onClose={busy ? () => {} : onClose} label={isCreate ? 'New museum' : 'Museum settings'}>
      <form className="sheet" onSubmit={submit} autoComplete="off">
        <h2>{isCreate ? 'New museum' : 'Museum settings'}</h2>

        <label>Museum name
          <input value={name} onChange={(e) => onName(e.target.value)} maxLength={40} placeholder="Stephen's Museum" />
        </label>

        {isCreate ? (
          <label>Your link
            <div className="slug-field">
              <span>{window.location.host}/m/</span>
              <input
                value={slug}
                onChange={(e) => { setSlugTouched(true); setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')) }}
                maxLength={60}
                placeholder="your-museum"
              />
            </div>
          </label>
        ) : (
          <p className="link-preview">{window.location.host}/m/<b>{slug}</b></p>
        )}

        {isCreate && (
          <fieldset className="choices style-pick">
            <legend>Starting style <small>(you can change every color later)</small></legend>
            {Object.entries(PRESETS).map(([key, p]) => (
              <label className="choice" key={key}>
                <input type="radio" name="preset" checked={preset === key} onChange={() => setPreset(key)} />
                <span><Facade colors={p.colors} /><b>{p.label}</b></span>
              </label>
            ))}
          </fieldset>
        )}

        <fieldset className="choices">
          <legend>Who can visit</legend>
          {Object.entries(VISIBILITY).map(([key, v]) => (
            <label className="choice" key={key}>
              <input type="radio" name="visibility" checked={visibility === key} onChange={() => setVisibility(key)} />
              <span><b>{v.label}</b><small>{v.hint}</small></span>
            </label>
          ))}
        </fieldset>

        {err && <p className="form-error" role="alert">{err}</p>}
        <div className="actions">
          {!isCreate && (
            <button type="button" className={`btn btn-danger ${confirmDel ? 'armed' : ''}`} onClick={del} disabled={busy}>
              {confirmDel ? 'Tap again to delete everything' : 'Delete museum'}
            </button>
          )}
          <span className="grow" />
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : isCreate ? 'Create' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
