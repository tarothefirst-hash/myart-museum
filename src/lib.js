import { supabase, BUCKET } from './supabase'

/* ---------- Colors ----------
   Every museum stores its own colors (museums.colors in the database).
   Building parts color the museum building; gallery parts color the hall inside. */

export const BUILDING_PARTS = [
  { key: 'roof', label: 'Roof' },
  { key: 'pediment', label: 'Roof inside' },
  { key: 'ornament', label: 'Roof top' },
  { key: 'frieze', label: 'Name band' },
  { key: 'columns', label: 'Columns' },
  { key: 'interior', label: 'Inner wall' },
  { key: 'door', label: 'Door' },
  { key: 'steps', label: 'Stairs' },
  { key: 'stepsShade', label: 'Stair sides' },
  { key: 'sky', label: 'Background' },
]

export const GALLERY_PARTS = [
  { key: 'wall', label: 'Wall' },
  { key: 'floor', label: 'Floor' },
  { key: 'frame', label: 'Frames' },
  { key: 'mat', label: 'Inside the frame' },
  { key: 'plaque', label: 'Plaques' },
]

const ALL_KEYS = [...BUILDING_PARTS, ...GALLERY_PARTS].map((p) => p.key)

/* Starting styles, named after Filipino materials and places. */
export const PRESETS = {
  narra: {
    label: 'Narra',
    colors: {
      roof: '#a0643a', pediment: '#7a4a2a', ornament: '#2f5d3a', frieze: '#7a4a2a',
      columns: '#e8cfa6', interior: '#4a2e1c', door: '#2f5d3a',
      steps: '#d9b98a', stepsShade: '#a0643a', sky: '#f3ecdf',
      wall: '#efe6d6', floor: '#7a4a2a', frame: '#4a2e1c', mat: '#fbf7ef', plaque: '#2f5d3a',
    },
  },
  palay: {
    label: 'Palay',
    colors: {
      roof: '#4f7a3a', pediment: '#2f5d3a', ornament: '#e0a93b', frieze: '#2f5d3a',
      columns: '#f1ead8', interior: '#1f3a24', door: '#7a4a2a',
      steps: '#e3d9bd', stepsShade: '#9b8a62', sky: '#e6eedd',
      wall: '#dfe8d3', floor: '#6b4a2a', frame: '#2f4a24', mat: '#fbf8ef', plaque: '#f1ead8',
    },
  },
  kubo: {
    label: 'Bahay Kubo',
    colors: {
      roof: '#8a7a3a', pediment: '#6b5d2a', ornament: '#4a2e1c', frieze: '#b59a52',
      columns: '#d8c38a', interior: '#5a4526', door: '#4a2e1c',
      steps: '#c8ad6a', stepsShade: '#8c7343', sky: '#eef0e2',
      wall: '#ebe3c9', floor: '#8c7343', frame: '#5a4526', mat: '#fffaf0', plaque: '#5d6b2f',
    },
  },
  kapis: {
    label: 'Kapis',
    colors: {
      roof: '#d8c4a0', pediment: '#b9a079', ornament: '#3f6b45', frieze: '#b9a079',
      columns: '#fbf6ea', interior: '#8a6a48', door: '#3f6b45',
      steps: '#efe4cf', stepsShade: '#c7b18c', sky: '#faf6ee',
      wall: '#f7f1e5', floor: '#b08a5f', frame: '#ffffff', mat: '#fffdf8', plaque: '#3f6b45',
    },
  },
}
export const DEFAULT_PRESET = 'narra'

/* Quick-pick colors: browns, greens, and a few Filipino accents (mango, banig red). */
export const SWATCHES = [
  '#3b2416', '#4a2e1c', '#7a4a2a', '#a0643a', '#c98b4f', '#d9b98a', '#e8cfa6', '#f3ecdf',
  '#1f3a24', '#2f5d3a', '#4f7a3a', '#7f9f5a', '#b5c98e', '#dfe8d3',
  '#e0a93b', '#b8432f', '#ffffff', '#2b2118',
]

/* Wall patterns and frame shapes. Saved with the museum's colors (wallStyle, frameStyle).
   A single artwork can also pick its own frame (artworks.frame). */
export const WALL_STYLES = [
  { key: 'plain', label: 'Plain' },
  { key: 'panels', label: 'Wood panels' },
  { key: 'sawali', label: 'Sawali weave' },
  { key: 'kapis', label: 'Kapis grid' },
  { key: 'stripes', label: 'Stripes' },
  { key: 'halfwall', label: 'Half wall' },
]

export const FRAME_STYLES = [
  { key: 'classic', label: 'Classic' },
  { key: 'thin', label: 'Thin' },
  { key: 'thick', label: 'Thick' },
  { key: 'double', label: 'Double line' },
  { key: 'bamboo', label: 'Bamboo' },
  { key: 'round', label: 'Rounded' },
  { key: 'none', label: 'No frame' },
]

const WALL_KEYS = WALL_STYLES.map((s) => s.key)
const FRAME_KEYS = FRAME_STYLES.map((s) => s.key)

/** The frame an artwork uses: its own choice, or the museum's default. */
export const frameOf = (art, colors) => (FRAME_KEYS.includes(art?.frame) ? art.frame : colors.frameStyle)

const HEX = /^#[0-9a-fA-F]{6}$/

/** Fills in missing colors from the default style and drops anything that isn't a plain #rrggbb color. */
export function resolveColors(saved) {
  const out = { ...PRESETS[DEFAULT_PRESET].colors, wallStyle: 'plain', frameStyle: 'classic' }
  if (saved && typeof saved === 'object') {
    for (const k of ALL_KEYS) if (typeof saved[k] === 'string' && HEX.test(saved[k])) out[k] = saved[k].toLowerCase()
    if (WALL_KEYS.includes(saved.wallStyle)) out.wallStyle = saved.wallStyle
    if (FRAME_KEYS.includes(saved.frameStyle)) out.frameStyle = saved.frameStyle
  }
  return out
}

/** Dark brown or cream text, whichever reads better on the given background. */
export function inkOn(hex) {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? '#2b2118' : '#fffaf1'
}

/** CSS variables that paint the hall, frames and plaques. */
export function hallVars(c) {
  return {
    '--wall': c.wall, '--floor': c.floor, '--frame': c.frame, '--mat': c.mat, '--plaque': c.plaque,
    '--plaque-ink': inkOn(c.plaque), '--hall-ink': inkOn(c.wall), '--floor-ink': inkOn(c.floor), '--sky': c.sky,
  }
}

/* ---------- Misc ---------- */

export const VISIBILITY = {
  public: { label: 'Public', hint: 'Shown on the home page' },
  unlisted: { label: 'Unlisted', hint: 'Only people with the link' },
  private: { label: 'Private', hint: 'Only you' },
}

export const slugify = (s) =>
  s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)

export const isValidSlug = (s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length >= 2 && s.length <= 60

export const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const imageUrl = (path) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl

export const withUrl = (a) => ({ ...a, url: imageUrl(a.image_path) })

export const museumLink = (slug) => `${window.location.origin}/m/${slug}`

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This image format is not supported. Try a JPG, PNG or WebP.')) }
    img.src = url
  })
}

/** Shrinks an image in the browser before upload: longest side 2000px, saved as WebP (or JPEG). */
export async function compressImage(file, maxSide = 2000) {
  let source
  try {
    source = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    source = await loadImageElement(file)
  }
  const scale = Math.min(1, maxSide / Math.max(source.width, source.height))
  const width = Math.round(source.width * scale)
  const height = Math.round(source.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d').drawImage(source, 0, 0, width, height)
  if (source.close) source.close()
  const toBlob = (type, q) => new Promise((r) => canvas.toBlob(r, type, q))
  let blob = await toBlob('image/webp', 0.85)
  if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg', 0.88)
  if (!blob) throw new Error('Could not process this image.')
  return { blob, width, height, type: blob.type, ext: blob.type === 'image/webp' ? 'webp' : 'jpg' }
}

export function friendlyError(error) {
  if (!error) return 'Something went wrong.'
  if (error.code === '23505') return 'That link is already taken. Try a different one.'
  return error.message || 'Something went wrong.'
}
