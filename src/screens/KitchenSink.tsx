import { useState, type ReactNode } from 'react'
import { useToast } from '@/context/ToastContext'
import { TypeBadge } from '@/components/TypeBadge'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChips,
  IconButton,
  InfoButton,
  LoadingBlock,
  Modal,
  PageHead,
  Panel,
  PokemonIcon,
  PokemonSprite,
  RulesModal,
  SearchField,
  Seg,
  Sheet,
  Skeleton,
  Tag,
  Overlay,
} from '@/ui'
import { CloseIcon } from '@/components/icons/CloseIcon'
import { AUDIENCE_LABEL, type Audience } from '@/lib/features'

/** Le catalogue du kit (dev seulement) : chaque composant, dans chacun de ses états (docs/UI-GUIDELINES.md §5). */
export function KitchenSink() {
  const { showToast } = useToast()
  const [chip, setChip] = useState<'tous' | 'soin' | 'balls'>('tous')
  const [seg, setSeg] = useState<'grille' | 'liste'>('grille')
  const [aud, setAud] = useState<Audience>('admin')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<null | 'sheet' | 'modal' | 'confirm' | 'rules' | 'overlay'>(null)
  const mons = [
    { numero: '025', nom: 'Pikachu' },
    { numero: '006', nom: 'Dracaufeu' },
    { numero: '133', nom: 'Évoli' },
    { numero: 'E-01', nom: 'Création du MJ', image_miniature: '' },
  ]
  return (
    <div className="h-full overflow-y-auto bg-app-bg text-cream p-4 flex flex-col gap-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold">Kitchen sink</h1>

      <Section title="Button">
        <div className="flex flex-wrap gap-2">
          {(['primary', 'secondary', 'success', 'danger', 'gold', 'blue', 'ghost'] as const).map((v) => (
            <Button key={v} variant={v}>
              {v}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-start">
          <Button size="sm">Petit</Button>
          <Button size="md">Moyen</Button>
          <Button size="lg" variant="primary">
            Grand
          </Button>
          <Button disabled>Désactivé</Button>
          <Button reason="Équipe pleine (3/3)">Ajouter à l'équipe</Button>
          <Button loading variant="primary">
            Envoi
          </Button>
        </div>
        <div className="flex gap-2">
          <IconButton label="Fermer">
            <CloseIcon className="w-5 h-5" />
          </IconButton>
          <IconButton label="Fermer" tone="dark">
            <CloseIcon className="w-5 h-5" />
          </IconButton>
          <InfoButton onClick={() => setOpen('rules')} />
        </div>
      </Section>

      <Section title="Panel, Tag, PageHead">
        <Panel title="Un panneau" aside={<Tag tone="gold">Nouveau</Tag>}>
          <p>Contenu crème.</p>
          <div className="flex flex-wrap gap-2 mt-2">
            {(['plain', 'gold', 'green', 'red', 'blue', 'dark', 'gm'] as const).map((t) => (
              <Tag key={t} tone={t}>
                {t}
              </Tag>
            ))}
          </div>
        </Panel>
        <Panel tone="card">
          <PageHead title="En-tête de section" aside={<span className="text-sm tabular-nums">4 / 151</span>} />
        </Panel>
        <Panel tone="gm" title="Panneau MJ">
          Réservé à l'espace MJ.
        </Panel>
      </Section>

      <Section title="FilterChips, Seg, SearchField">
        <FilterChips
          label="Catégorie"
          value={chip}
          onChange={setChip}
          options={[
            { value: 'tous', label: 'Tous', count: 12 },
            { value: 'soin', label: 'Soin', count: 3 },
            { value: 'balls', label: 'Balls', count: 5 },
          ]}
        />
        <Seg
          label="Affichage"
          value={seg}
          onChange={setSeg}
          options={[
            { value: 'grille', label: 'Grille' },
            { value: 'liste', label: 'Liste' },
          ]}
        />
        <Seg
          label="Audience"
          dark
          value={aud}
          onChange={setAud}
          options={(['off', 'admin', 'all'] as const).map((v) => ({ value: v, label: AUDIENCE_LABEL[v] }))}
        />
        <SearchField label="Rechercher un Pokémon" value={q} onChange={setQ} />
      </Section>

      <Section title="PokemonSprite (animé) et PokemonIcon (atlas)">
        <div className="flex flex-wrap gap-4 items-end bg-cream rounded-lg p-3 text-ink">
          {mons.map((m) => (
            <div key={m.numero} className="flex flex-col items-center gap-1">
              <PokemonSprite pokemon={m} size={96} />
              <PokemonIcon pokemon={m} />
              <span className="text-xs">{m.nom}</span>
            </div>
          ))}
          <div className="flex flex-col items-center gap-1">
            <PokemonSprite pokemon={mons[0]} size={96} silhouette />
            <PokemonIcon pokemon={mons[0]} silhouette />
            <span className="text-xs">Silhouette</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <PokemonSprite pokemon={mons[0]} size={96} shiny />
            <span className="text-xs">Chromatique</span>
          </div>
          <TypeBadge type="Électrik" />
        </div>
      </Section>

      <Section title="EmptyState, Skeleton">
        <Panel>
          <EmptyState title="Aucun objet dans cette catégorie." action={<Button size="sm">Tout voir</Button>}>
            Cherche un objet ci-dessus pour l'ajouter.
          </EmptyState>
        </Panel>
        <Panel>
          <LoadingBlock rows={2} />
          <Skeleton className="h-6 w-32 mt-2" />
        </Panel>
      </Section>

      <Section title="Dialogues et toasts">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setOpen('sheet')}>Sheet</Button>
          <Button onClick={() => setOpen('modal')}>Modal</Button>
          <Button onClick={() => setOpen('confirm')}>Confirm</Button>
          <Button onClick={() => setOpen('overlay')}>Overlay</Button>
          <Button onClick={() => showToast('Pikachu ajouté à l’équipe !')}>Toast info</Button>
          <Button onClick={() => showToast('Objet ajouté.', 'success')}>Toast succès</Button>
          <Button onClick={() => showToast('Impossible d’enregistrer.', 'error')}>Toast erreur</Button>
        </div>
      </Section>

      {open === 'sheet' && (
        <Sheet
          title="Pikachu"
          onClose={() => setOpen(null)}
          footer={
            <Button variant="primary" block>
              Ajouter à l'équipe
            </Button>
          }
        >
          <div className="p-4 flex flex-col gap-3">
            {Array.from({ length: 12 }, (_, i) => (
              <p key={i}>Ligne {i + 1} du contenu qui défile.</p>
            ))}
          </div>
        </Sheet>
      )}
      {open === 'overlay' && (
        <Overlay
          label="Un ancien popup"
          onClose={() => setOpen(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="bg-cream border-[3px] border-ink rounded-[var(--radius-pixel)] max-w-xs w-full p-6 text-ink">
            <p className="mb-4">Un ancien popup, gardé tel quel, avec le comportement des dialogues.</p>
            <Button onClick={() => setOpen(null)}>Fermer</Button>
          </div>
        </Overlay>
      )}
      {open === 'modal' && (
        <Modal title="Une décision" onClose={() => setOpen(null)} footer={<Button onClick={() => setOpen(null)}>OK</Button>}>
          Un message court.
        </Modal>
      )}
      {open === 'confirm' && (
        <ConfirmDialog
          title="Relâcher Pikachu ?"
          message="Il quittera ton roster pour de bon."
          confirmLabel="Relâcher"
          danger
          onConfirm={() => setOpen(null)}
          onCancel={() => setOpen(null)}
        />
      )}
      {open === 'rules' && (
        <RulesModal
          title="Pension Pokémon"
          onClose={() => setOpen(null)}
          rules={[
            { title: 'Dépose un Pokémon', text: 'Il gagne de l’XP chaque heure.' },
            { title: 'Récupère-le', text: 'Quand tu veux, avec son XP gagnée.' },
          ]}
        />
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-bold text-gold">{title}</h2>
      {children}
    </section>
  )
}
