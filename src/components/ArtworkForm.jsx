import { useEffect, useState } from 'react'
import Modal from './Modal'
import { FRAME_STYLES } from '../lib'

const MAX_RAW_BYTES = 25 * 1024 * 1024

/** Add a new piece (with image) or edit an existing piece's plaque. */
export default function ArtworkForm({ mode, initial, defaultFrame = 'classic', onSubmit, onClose }) {
  const isAdd = mode === 'add'
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(initial?.url || null)
  const [title, setTitle] = useState(initial?.title || '')
  const [year, setYear] = useState(initial?.year || '')
  const [medium, setMedium] = useState(initial?.medium || '')
  const [note, setNote] = useState(initial?.note || '')
  const [frame, setFrame] = useState(initial?.frame || null)
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => () => {
    if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview)
  }, [preview])

  function pick(f) {
    if (!f) return
    if (!f.type.startsWith('image/')) return setErr('Please choose an image file (JPG, PNG or WebP).')
    if (f.size > MAX_RAW_BYTES) return setErr('That image is over 25 MB. Try a smaller one.')
    setErr('')
    setFile(f)
    setPreview(URL.createObjectURL(f))
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 80))
  }

  async function submit(e) {
    e.preventDefault()
    if (isAdd && !file) return setErr('Choose an image first.')
    setBusy(true)
    setErr('')
    try {
      await onSubmit(
        {
          title: title.trim() || 'Untitled',
          year: year.trim() || null,
          medium: medium.trim() || null,
          note: note.trim() || null,
          frame,
        },
        file,
      )
    } catch (ex) {
      setErr(ex.message || 'Something went wrong.')
      setBusy(false)
    }
  }

  return (
    <Modal onClose={busy ? () => {} : onClose} label={isAdd ? 'Add art' : 'Edit piece'}>
      <form className="sheet" onSubmit={submit} autoComplete="off">
        <h2>{isAdd ? 'Add art' : 'Edit piece'}</h2>

        {isAdd ? (
          <label
            className={`drop ${over ? 'over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setOver(true) }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]) }}
          >
            <input type="file" accept="image/*" onChange={(e) => pick(e.target.files[0])} />
            <span>{file ? file.name : 'Choose an image or drop it here'}</span>
            {preview && <img src={preview} alt="Preview" />}
          </label>
        ) : (
          preview && <img className="edit-preview" src={preview} alt="" />
        )}

        <label>Title (goes on the plaque)
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Untitled" />
        </label>
        <div className="row">
          <label>Year<input value={year} onChange={(e) => setYear(e.target.value)} maxLength={10} inputMode="numeric" placeholder="2026" /></label>
          <label>Medium<input value={medium} onChange={(e) => setMedium(e.target.value)} maxLength={60} placeholder="Oil on canvas" /></label>
        </div>
        <label>Note for visitors
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={300} placeholder="What should people know about this piece?" />
        </label>

        <div className="frame-pick">
          <span>Frame</span>
          <div className="frame-opts">
            {[{ key: null, label: 'Museum default' }, ...FRAME_STYLES].map((s) => (
              <button
                type="button" key={s.key ?? 'default'}
                className={`frame-opt ${frame === s.key ? 'on' : ''}`}
                onClick={() => setFrame(s.key)}
                aria-pressed={frame === s.key}
              >
                <i className={`frame fr-${s.key ?? defaultFrame}`}><i className="mat" /></i>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {err && <p className="form-error" role="alert">{err}</p>}
        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? (isAdd ? 'Uploading…' : 'Saving…') : isAdd ? 'Add to museum' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
