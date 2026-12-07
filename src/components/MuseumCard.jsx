import { Link } from 'react-router-dom'
import Facade from './Facade'
import { resolveColors, VISIBILITY } from '../lib'

/** A museum in a list: its own building, in its own colors. */
export default function MuseumCard({ museum, showVisibility = false }) {
  return (
    <Link to={`/m/${museum.slug}`} className="card">
      <div className="card-art"><Facade colors={resolveColors(museum.colors)} /></div>
      <div className="card-body">
        <b>{museum.name}</b>
        <span>
          {museum.owner_name ? `by ${museum.owner_name}` : `/m/${museum.slug}`}
          {showVisibility && <i className="badge badge-views">{museum.views || 0} {museum.views === 1 ? 'view' : 'views'}</i>}
          {showVisibility && <i className={`badge badge-${museum.visibility}`}>{VISIBILITY[museum.visibility]?.label}</i>}
        </span>
      </div>
    </Link>
  )
}
