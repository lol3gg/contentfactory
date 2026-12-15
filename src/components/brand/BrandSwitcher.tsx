import { BRANDS } from '../../data/brands'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'
import { BrandLogo } from './BrandLogo'

const OPTIONS: BrandId[] = ['beauty-suite', 'manny-flow', 'devology']

interface Props {
  size?: 'default' | 'lg'
}

export function BrandSwitcher({ size = 'default' }: Props) {
  const { state, setActiveBrand } = useFactory()

  return (
    <div
      className={`brand-switcher${size === 'lg' ? ' brand-switcher-lg' : ''}`}
      role="tablist"
      aria-label="Progetto brand"
    >
      {OPTIONS.map((id) => {
        const brand = BRANDS[id]
        const active = state.activeBrandId === id
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`brand-chip${active ? ' active' : ''}${id === 'devology' ? ' brand-chip-devology' : ''}`}
            style={{ ['--chip-accent' as string]: brand.accent }}
            onClick={() => setActiveBrand(id)}
          >
            <BrandLogo brand={brand} size={size === 'lg' ? 20 : 16} />
            <span>{brand.shortName}</span>
          </button>
        )
      })}
    </div>
  )
}
