import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useContent } from '../../context/ContentContext'
import type { Fabric, FabricCategory, FabricColor, StockStatus } from '../../data/fabrics'
import { fabricCategories, filterFabrics } from '../../lib/fabricsUi'
import { uploadFabricImage } from '../../lib/storage'
import { db, deletePhotoFiles } from '../../lib/adminApi'

const categories: FabricCategory[] = [
  'Lawn',
  'Boski',
  'Wash & Wear',
  'Linen',
  'Winter',
  'Satin',
  'Occasion',
  'Shalwar Kameez',
  'Waistcoat',
  'Coat',
]

const stockOptions: { value: StockStatus; label: string }[] = [
  { value: 'in_stock', label: 'In stock' },
  { value: 'low', label: 'Low' },
  { value: 'ask', label: 'Ask' },
]

const emptyColor = (): FabricColor => ({
  id: '',
  name: '',
  swatch: '#c8c4bc',
  stock: 'in_stock',
})

const emptyFabric = (): Fabric => ({
  id: '',
  name: '',
  category: 'Lawn',
  pricePerMeter: 0,
  note: '',
  description: '',
  colors: [emptyColor()],
  dummy: true,
})

/** Cover + colour photo URLs of a fabric. */
function photoUrls(fabric: Pick<Fabric, 'image' | 'colors'> | null | undefined) {
  if (!fabric) return []
  return [fabric.image, ...fabric.colors.map((c) => c.image)].filter((u): u is string => Boolean(u))
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function AdminFabricsPage() {
  const { fabrics, refresh } = useContent()
  const [editing, setEditing] = useState<Fabric | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<FabricCategory | 'All'>('All')

  const sorted = useMemo(() => {
    const filtered = filterFabrics(fabrics, query, category)
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name))
  }, [fabrics, query, category])

  // Every photo uploaded while this editor is open (including ones later replaced).
  const uploadedRef = useRef<string[]>([])

  /** Close the editor; photos uploaded in it but never saved are deleted. */
  const closeEditor = () => {
    void deletePhotoFiles(uploadedRef.current)
    uploadedRef.current = []
    setEditing(null)
  }

  const startCreate = () => {
    uploadedRef.current = []
    setEditing(emptyFabric())
    setError(null)
  }

  const startEdit = (fabric: Fabric) => {
    uploadedRef.current = []
    setEditing({
      ...fabric,
      colors: fabric.colors.length ? fabric.colors.map((c) => ({ ...c })) : [emptyColor()],
    })
    setError(null)
  }

  const updateColor = (index: number, patch: Partial<FabricColor>) => {
    setEditing((prev) => {
      if (!prev) return prev
      const colors = prev.colors.map((c, i) => (i === index ? { ...c, ...patch } : c))
      return { ...prev, colors }
    })
  }

  const addColor = () => {
    setEditing((prev) =>
      prev ? { ...prev, colors: [...prev.colors, emptyColor()] } : prev,
    )
  }

  const removeColor = (index: number) => {
    setEditing((prev) => {
      if (!prev) return prev
      const colors = prev.colors.filter((_, i) => i !== index)
      return { ...prev, colors: colors.length ? colors : [emptyColor()] }
    })
  }

  const uploadCover = async (file: File | undefined) => {
    if (!file) return
    const folder = `covers/${editing?.id || slugify(editing?.name ?? '') || 'new'}`
    setUploading('cover')
    setError(null)
    try {
      const url = await uploadFabricImage(file, folder)
      uploadedRef.current.push(url)
      setEditing((prev) => (prev ? { ...prev, image: url } : prev))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cover upload failed.')
    } finally {
      setUploading(null)
    }
  }

  const uploadColorImage = async (index: number, file: File | undefined) => {
    if (!file || !editing) return
    const color = editing.colors[index]
    const fabricKey = editing.id || slugify(editing.name) || 'new'
    const colorKey = slugify(color?.name ?? '') || `color-${index + 1}`
    setUploading(`color-${index}`)
    setError(null)
    try {
      const url = await uploadFabricImage(file, `colors/${fabricKey}/${colorKey}`)
      uploadedRef.current.push(url)
      setEditing((prev) => {
        if (!prev) return prev
        const colors = prev.colors.map((c, i) => (i === index ? { ...c, image: url } : c))
        return { ...prev, colors }
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Colour image upload failed.')
    } finally {
      setUploading(null)
    }
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return

    const id = editing.id || slugify(editing.name)
    if (!id || !editing.name) {
      setError('Name is required.')
      return
    }

    const colors: FabricColor[] = []
    for (const [i, c] of editing.colors.entries()) {
      const name = c.name.trim()
      if (!name) {
        setError(`Colour ${i + 1} needs a name.`)
        return
      }
      colors.push({
        id: c.id || slugify(name),
        name,
        swatch: c.swatch.trim() || '#c8c4bc',
        stock: c.stock,
        ...(c.image ? { image: c.image } : {}),
      })
    }

    if (!colors.length) {
      setError('Add at least one colour.')
      return
    }

    setBusy(true)
    setError(null)
    const sortOrder = fabrics.findIndex((f) => f.id === id)
    const { error: saveError } = await db.from('fabrics').upsert({
      id,
      name: editing.name.trim(),
      category: editing.category,
      price_per_meter: Number(editing.pricePerMeter) || 0,
      note: editing.note,
      description: editing.description,
      colors,
      image: editing.image ?? null,
      sort_order: sortOrder >= 0 ? sortOrder : fabrics.length,
    })
    setBusy(false)

    if (saveError) {
      setError(saveError.message)
      return
    }

    // Old photos that were removed or replaced, and unused uploads, are deleted for good.
    // (The server keeps any file a fabric still shows.)
    void deletePhotoFiles([...photoUrls(fabrics.find((f) => f.id === id)), ...uploadedRef.current])
    uploadedRef.current = []
    setEditing(null)
    await refresh()
  }

  const remove = async (fabric: Fabric) => {
    const photos = photoUrls(fabric)
    const note = photos.length ? ` Its ${photos.length} photo(s) will also be deleted permanently.` : ''
    if (!window.confirm(`Delete “${fabric.name}”?${note} This cannot be undone.`)) return
    const { error: delError } = await db.from('fabrics').delete().eq('id', fabric.id)
    if (delError) {
      setError(delError.message)
      return
    }
    await deletePhotoFiles(photos)
    if (editing?.id === fabric.id) {
      uploadedRef.current = []
      setEditing(null)
    }
    await refresh()
  }

  return (
    <div className="admin-stack">
      <header className="admin-page-head row">
        <div>
          <h2>Collections</h2>
          <p className="admin-muted">
            Same list as the website. Click a name to edit here — “View site” opens the public
            page in a new tab.
          </p>
        </div>
        <button type="button" className="admin-btn" onClick={startCreate}>
          Add collection
        </button>
      </header>

      <div className="admin-toolbar">
        <label className="admin-field">
          <span className="visually-hidden">Search collections</span>
          <input
            type="search"
            placeholder="Search name, colour, category…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="admin-filter-row" role="group" aria-label="Filter by category">
          {fabricCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-chip${category === cat ? ' is-active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        <p className="admin-muted">
          {sorted.length} of {fabrics.length} collections
        </p>
      </div>

      {error ? <p className="admin-error">{error}</p> : null}

      {editing ? (
        <form className="admin-card block" onSubmit={(e) => void save(e)}>
          <h3>{editing.id ? 'Edit collection' : 'New collection'}</h3>
          <div className="admin-grid-2">
            <label className="admin-field">
              <span>Name</span>
              <input
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                required
              />
            </label>
            <label className="admin-field">
              <span>Category</span>
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value as FabricCategory })
                }
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Price per metre (Rs)</span>
              <input
                type="number"
                min={0}
                value={editing.pricePerMeter}
                onChange={(e) =>
                  setEditing({ ...editing, pricePerMeter: Number(e.target.value) })
                }
                required
              />
            </label>
            <label className="admin-field">
              <span>Short note</span>
              <input
                value={editing.note}
                onChange={(e) => setEditing({ ...editing, note: e.target.value })}
              />
            </label>
          </div>
          <label className="admin-field">
            <span>Description</span>
            <textarea
              rows={3}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />
          </label>

          <div className="admin-field">
            <span>Cover image</span>
            <div className="admin-media-row">
              {editing.image ? (
                <img src={editing.image} alt="" className="admin-thumb" />
              ) : (
                <div className="admin-thumb placeholder" aria-hidden />
              )}
                  <div className="admin-media-controls">
                <input
                  type="file"
                  accept="image/*,.heic,.heif,image/heic,image/heif"
                  disabled={busy || uploading !== null}
                  onChange={(e) => void uploadCover(e.target.files?.[0])}
                />
                {uploading === 'cover' ? (
                  <span className="admin-hint">Uploading (HEIC converts to JPG)…</span>
                ) : (
                  <span className="admin-hint">
                    JPG, PNG, WebP, HEIC — converted and resized for the web automatically.
                  </span>
                )}
                {editing.image ? (
                  <button
                    type="button"
                    className="admin-link-btn danger"
                    onClick={() =>
                      setEditing((prev) => (prev ? { ...prev, image: undefined } : prev))
                    }
                  >
                    Delete cover photo
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="admin-colors">
            <div className="admin-colors-head">
              <h4>Colours</h4>
              <button type="button" className="admin-btn ghost" onClick={addColor}>
                Add colour
              </button>
            </div>
            <p className="admin-muted">
              Each colour needs a name, swatch, stock status, and optional photo.
            </p>

            {editing.colors.map((color, index) => (
              <div key={`${color.id || 'new'}-${index}`} className="admin-color-card">
                <div className="admin-media-row">
                  {color.image ? (
                    <img src={color.image} alt="" className="admin-thumb" />
                  ) : (
                    <div
                      className="admin-thumb"
                      style={{ background: color.swatch }}
                      aria-hidden
                    />
                  )}
                  <div className="admin-media-controls">
                    <input
                      type="file"
                      accept="image/*,.heic,.heif,image/heic,image/heif"
                      disabled={busy || uploading !== null}
                      onChange={(e) => void uploadColorImage(index, e.target.files?.[0])}
                    />
                    {uploading === `color-${index}` ? (
                      <span className="admin-hint">Uploading (HEIC converts to JPG)…</span>
                    ) : null}
                    {color.image ? (
                      <button
                        type="button"
                        className="admin-link-btn danger"
                        onClick={() => updateColor(index, { image: undefined })}
                      >
                        Delete photo
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="admin-grid-2">
                  <label className="admin-field">
                    <span>Colour name</span>
                    <input
                      value={color.name}
                      onChange={(e) => updateColor(index, { name: e.target.value })}
                      placeholder="e.g. Ivory"
                      required
                    />
                  </label>
                  <label className="admin-field">
                    <span>Stock</span>
                    <select
                      value={color.stock}
                      onChange={(e) =>
                        updateColor(index, { stock: e.target.value as StockStatus })
                      }
                    >
                      {stockOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="admin-field">
                    <span>Swatch colour</span>
                    <div className="admin-swatch-field">
                      <input
                        type="color"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(color.swatch) ? color.swatch : '#c8c4bc'
                        }
                        onChange={(e) => updateColor(index, { swatch: e.target.value })}
                        aria-label={`Swatch for ${color.name || `colour ${index + 1}`}`}
                      />
                      <input
                        value={color.swatch}
                        onChange={(e) => updateColor(index, { swatch: e.target.value })}
                        placeholder="#c8c4bc"
                      />
                    </div>
                  </label>
                </div>

                <div className="admin-actions">
                  <button
                    type="button"
                    className="admin-link-btn danger"
                    onClick={() => removeColor(index)}
                  >
                    Remove colour
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="admin-actions">
            <button type="submit" className="admin-btn" disabled={busy || uploading !== null}>
              {busy ? 'Saving…' : 'Save'}
            </button>
            <span className="admin-hint">Deleted or replaced photos are removed from storage when you save.</span>
            <button type="button" className="admin-btn ghost" onClick={closeEditor}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Colours</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={5} className="admin-muted">
                  No collections match this search. If the website still shows extra fabrics,
                  they were starter/demo data — add them here or import starter content from the
                  dashboard.
                </td>
              </tr>
            ) : null}
            {sorted.map((fabric) => (
              <tr key={fabric.id}>
                <td>
                  <button type="button" className="admin-name-btn" onClick={() => startEdit(fabric)}>
                    {fabric.name}
                  </button>
                </td>
                <td>{fabric.category}</td>
                <td>Rs {fabric.pricePerMeter}</td>
                <td>{fabric.colors.length}</td>
                <td className="admin-row-actions">
                  <button type="button" className="admin-link-btn" onClick={() => startEdit(fabric)}>
                    Edit
                  </button>
                  <Link
                    className="admin-link-btn"
                    to={`/collection/${fabric.id}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View site
                  </Link>
                  <button
                    type="button"
                    className="admin-link-btn danger"
                    onClick={() => void remove(fabric)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
