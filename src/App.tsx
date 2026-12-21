import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react'
import { usePokemon } from './hooks/usePokemon'
import { useAttacks } from './hooks/useAttacks'
import { usePlayerContext } from './context/PlayerContext'
import { usePlayerPokemon } from './hooks/usePlayerPokemon'
import { backfillVitalsFromLocalStorage } from './lib/vitalsBackfill'
import { useOnlineState } from './hooks/useOnlineState'
import { shouldShowSessionAnnouncement } from './lib/onlineSession'
import { SessionAnnouncementModal } from './components/SessionAnnouncementModal'
import { getMaxHp } from './lib/maxHp'
import { useItems } from './hooks/useItems'
import { usePlayerItems } from './hooks/usePlayerItems'
import { usePokemonEvolutions } from './hooks/usePokemonEvolutions'
import { useAdminParameters } from './hooks/useAdminParameters'
import { useGiftLootboxes } from './hooks/useGiftLootboxes'
import { useCasinoConfig } from './hooks/useCasinoConfig'
import { useMinigamesPlayerState } from './hooks/useMinigamesPlayerState'
import { useChatMessages } from './hooks/useChatMessages'
import { useChatUnread } from './hooks/useChatUnread'
import { useToast } from './context/ToastContext'
import type { Pokemon } from './types'
import { POKEDOLLAR_ITEM_NAME } from './types'
import { maybeResetGiftTimerOnEntry } from './lib/gifting'
import { logHistoryEvent } from './lib/historyLog'
import { ManualDiscoveryModal } from './components/ManualDiscoveryModal'
import { ScannerModal } from './components/ScannerModal'
import { LoginModal } from './components/LoginModal'
import { HomeTab } from './components/HomeTab'
import { PokedexTab } from './components/PokedexTab'
import { TeamTab } from './components/TeamTab'
import { SacTab } from './components/SacTab'
import { CarteTab } from './components/CarteTab'
import { SettingsPopup } from './components/SettingsPopup'
import { PlayerProfilePopup } from './components/PlayerProfilePopup'
import { NotificationPromptModal } from './components/NotificationPromptModal'
import { usePushNotifications } from './hooks/usePushNotifications'
import { isMobileDevice } from './lib/pushNotifications'
import { featureOpen } from './lib/features'
import { navigate, segments, usePath } from './app/router'
import { NavBar, TopBar, type NavId, type NavItem } from './app/Shell'
import { usePageTitle } from './app/pageTitle'
import { OfflineBanner } from './app/OfflineBanner'
import { ACTIVITY_TITLES, useActivities } from './app/useActivities'
import { ActivityScreen } from './app/ActivityScreen'
import { useIsActivityLocked } from './app/activityLock'
import { ChatScreen } from './app/ChatScreen'
import { DiscoveryCelebration } from './app/DiscoveryCelebration'
import { EmptyState, LoadingBlock, Button } from './ui'

const GmSpace = lazy(() => import('./app/GmSpace').then((m) => ({ default: m.GmSpace })))

const NAV_TITLES: Record<NavId, string> = {
  accueil: 'Accueil',
  pokedex: 'Pokédex',
  pokemon: 'Mes Pokémon',
  sac: 'Sac',
  carte: 'Carte',
}

export default function App() {
  const path = usePath()
  const activityLocked = useIsActivityLocked()
  const [first, second] = segments(path)
  const { pokemon, discovered, discoverPokemon, undiscoverPokemon, refetch } = usePokemon()
  const { byName: attacksByName, refetch: refetchAttacks } = useAttacks()
  const { player, players, playersLoading, login, logout, updatePlayer } = usePlayerContext()
  const { roster, addOwnedPokemon, setNextGiftAt } = usePlayerPokemon(player?.id ?? null)
  const { items, byName: itemsByName, refetch: refetchItems } = useItems()
  const playerItems = usePlayerItems(player?.id ?? null)
  const { byPokemonNom: evolutionsByPokemonNom, refetch: refetchEvolutions } = usePokemonEvolutions()
  const { parameters } = useAdminParameters()
  const { lootboxes, speciesAssignments } = useGiftLootboxes()
  const { config: casinoConfig } = useCasinoConfig()
  const { state: minigamesPlayerState } = useMinigamesPlayerState(player?.id ?? null)
  const notificationsAvailable =
    parameters.feature_gifting_enabled ||
    ((casinoConfig.slots_enabled || casinoConfig.dice_enabled) && casinoConfig.ticket_full_notify_enabled)
  const { showToast } = useToast()
  const push = usePushNotifications(player?.id ?? null)
  const [isAdmin, setIsAdmin] = useState(() => sessionStorage.getItem('adminMode') === 'true')
  const open = (key: Parameters<typeof featureOpen>[1]) => featureOpen(parameters, key, isAdmin)

  // Invitation à activer les notifications à l'ouverture, tant qu'elles ne le sont pas (uniquement sur mobile ;
  // rien à proposer si le navigateur les a bloquées, si elles sont déjà actives, ou si la PWA n'est pas installée
  // sur iOS).
  const [notifPromptDismissed, setNotifPromptDismissed] = useState(false)
  const showNotifPrompt =
    !notifPromptDismissed &&
    !!player &&
    notificationsAvailable &&
    isMobileDevice() &&
    push.supported &&
    !push.needsInstall &&
    push.ready &&
    push.permission !== 'denied' &&
    !push.subscribed
  const [showMenu, setShowMenu] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [showManualModal, setShowManualModal] = useState(false)
  const [showScannerModal, setShowScannerModal] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)

  // Mode En ligne. L'écran partagé s'ouvre dans un SECOND onglet, à côté du Pokédex : ça suppose un grand écran.
  // Au téléphone on ne propose donc rien — le joueur y garde son sac et sa fiche, le plateau est sur l'écran de la
  // table. Cible nommée : recliquer réutilise l'onglet déjà ouvert.
  const online = useOnlineState()
  const onlineEnabled = open('online')
  const [sessionDismissed, setSessionDismissed] = useState(false)
  const [isMobile] = useState(() => isMobileDevice())
  const openOnlineTab = () => {
    window.open('/display', 'pokedex-online')
  }
  const showSessionAnnouncement = onlineEnabled && !sessionDismissed && shouldShowSessionAnnouncement(online.state)

  // Le chat vit dans la barre du haut (avec son compteur) et sur sa propre page.
  const chat = useChatMessages()
  const { unreadCount, markSeen } = useChatUnread(chat.messages, player?.id ?? null)
  const chatOpen = !!player && open('chat')

  const activities = useActivities({ player, isGm: isAdmin, parameters, roster, playerItems })

  // Chorégraphie post-découverte : célébration puis ouverture de la fiche dans le Pokédex.
  const [celebration, setCelebration] = useState<Pokemon | null>(null)
  const celebrationTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(celebrationTimer.current), [])

  const pokemonByName = useMemo(() => new Map(pokemon.map((p) => [p.nom, p])), [pokemon])

  // Reprise unique des PV/statuts encore stockés dans le localStorage de cet appareil (avant leur passage en base
  // avec le mode En ligne). Ne s'exécute qu'une fois par appareil et n'écrase jamais une valeur déjà en base.
  useEffect(() => {
    if (roster.length === 0 || pokemon.length === 0) return
    void backfillVitalsFromLocalStorage(roster, (pp) => getMaxHp(pp, pokemonByName.get(pp.pokemon_nom)))
  }, [roster, pokemon.length, pokemonByName])

  const teamFull = player?.is_npc ? false : roster.filter((r) => r.in_team).length >= parameters.max_team_size

  const handleAddToRoster = async (p: Pokemon) => {
    const inTeam = !teamFull
    const created = await addOwnedPokemon(p.nom, p.numero, inTeam)
    if (created) {
      if (player) {
        void logHistoryEvent('team', 'pokemon_new', player.id, {
          pokemon_nom: p.nom,
          player_pokemon_id: created.id,
          nickname: null,
          destination: inTeam ? 'team' : 'pc',
        })
      }
      await maybeResetGiftTimerOnEntry({
        giftingEnabled: parameters.feature_gifting_enabled,
        isNpc: player?.is_npc ?? false,
        wasInTeam: false,
        willBeInTeam: inTeam,
        pokemonNom: p.nom,
        playerPokemonId: created.id,
        lootboxes,
        speciesAssignments,
        setNextGiftAt,
      })
    }
    showToast(`${p.nom} ajouté ${inTeam ? "à l'équipe" : 'au PC'} !`, 'success')
  }

  // Attribué au joueur actuellement connecté sur cet appareil (discovered_pokemon est campagne-wide, sans
  // player_id) — si personne n'est connecté, on ne log pas.
  const logPokedexDiscovery = (p: Pokemon) => {
    if (!player) return
    void logHistoryEvent('pokedex', 'pokedex_add', player.id, { pokemon_nom: p.nom, total: discovered.size + 1 })
  }

  const handleDiscoverWithCelebration = async (p: Pokemon) => {
    await discoverPokemon(p.nom)
    logPokedexDiscovery(p)
    setCelebration(p)
    clearTimeout(celebrationTimer.current)
    celebrationTimer.current = window.setTimeout(() => {
      setCelebration(null)
      if (open('pokedex')) navigate(`/pokedex/${encodeURIComponent(p.numero)}`)
    }, 1300)
  }

  const handleAdminLogout = () => {
    sessionStorage.removeItem('adminMode')
    setIsAdmin(false)
    if (first === 'mj') navigate('/', { replace: true })
  }

  const canScan = open('pokedex') && open('photo_capture')

  const navItems: NavItem[] = [
    { id: 'pokedex', label: 'Pokédex', path: '/pokedex', visible: open('pokedex') },
    { id: 'pokemon', label: 'Pokémon', path: '/pokemon', visible: !!player && open('pokemon') },
    { id: 'accueil', label: 'Accueil', path: '/', visible: true },
    { id: 'sac', label: 'Sac', path: '/sac', visible: !!player && open('inventory') },
    { id: 'carte', label: 'Carte', path: '/carte', visible: open('map') },
  ]

  // Quelle page ? Une adresse inconnue, ou une page fermée (déconnexion, fonctionnalité éteinte), mène à l'accueil.
  const nav: NavId | null =
    first === undefined
      ? 'accueil'
      : first === 'pokedex' && open('pokedex')
        ? 'pokedex'
        : first === 'pokemon' && player && open('pokemon')
          ? 'pokemon'
          : first === 'sac' && player && open('inventory')
            ? 'sac'
            : first === 'carte' && open('map')
              ? 'carte'
              : first === 'activites' || first === 'chat'
                ? 'accueil'
                : null
  const activity = first === 'activites' ? activities.find((a) => a.id === second) : undefined
  const isGmRoute = first === 'mj' && isAdmin
  const known = nav !== null && (first !== 'activites' || !!activity) && (first !== 'chat' || chatOpen)
  // Une adresse qui ne mène nulle part (ou plus) revient à l'accueil, une fois les données chargées.
  const ready = !playersLoading
  useEffect(() => {
    if (!ready || isGmRoute) return
    if (!known) navigate('/', { replace: true, force: true })
  }, [ready, known, isGmRoute])

  const title = activity
    ? activity.name
    : first === 'chat'
      ? 'Chat'
      : first === 'activites'
        ? (ACTIVITY_TITLES[second ?? ''] ?? 'Accueil')
        : NAV_TITLES[nav ?? 'accueil']
  usePageTitle(isGmRoute ? 'Espace MJ' : title)

  const onImportSuccess = () => {
    refetch()
    refetchAttacks()
    refetchItems()
    refetchEvolutions()
  }

  const dialogs = (
    <>
      {showMenu && (
        <SettingsPopup
          player={player}
          isAdmin={isAdmin}
          notificationsAvailable={notificationsAvailable}
          onRequestLogin={() => {
            setShowMenu(false)
            setShowLoginModal(true)
          }}
          onOpenProfile={() => {
            setShowMenu(false)
            setShowProfile(true)
          }}
          onLogout={logout}
          onAdminSuccess={() => {
            setIsAdmin(true)
            setShowMenu(false)
            navigate('/mj')
          }}
          onAdminLogout={handleAdminLogout}
          onClose={() => setShowMenu(false)}
        />
      )}

      {showProfile && player && (
        <PlayerProfilePopup
          player={player}
          canEdit={true}
          parameters={parameters}
          onUpdate={updatePlayer}
          magikarpHighScore={minigamesPlayerState?.magikarp_high_score ?? 0}
          onLogout={() => {
            logout()
            setShowProfile(false)
          }}
          onClose={() => setShowProfile(false)}
        />
      )}

      {showLoginModal && (
        <LoginModal
          players={players}
          loading={playersLoading}
          isAdmin={isAdmin}
          onSelect={(p) => {
            login(p)
            setShowLoginModal(false)
          }}
          onClose={() => setShowLoginModal(false)}
        />
      )}

      {showManualModal && (
        <ManualDiscoveryModal
          pokemon={pokemon}
          discovered={discovered}
          onDiscover={handleDiscoverWithCelebration}
          onClose={() => setShowManualModal(false)}
        />
      )}

      {showScannerModal && (
        <ScannerModal
          pokemon={pokemon}
          discovered={discovered}
          onDiscover={handleDiscoverWithCelebration}
          onClose={() => setShowScannerModal(false)}
        />
      )}

      {showNotifPrompt && (
        <NotificationPromptModal
          loading={push.loading}
          onEnable={() => {
            void push
              .enable()
              .then((ok) => {
                if (!ok) showToast('Notifications non activées.')
              })
              .finally(() => setNotifPromptDismissed(true))
          }}
          onClose={() => setNotifPromptDismissed(true)}
        />
      )}

      {showSessionAnnouncement && (
        <SessionAnnouncementModal state={online.state} onClose={() => setSessionDismissed(true)} />
      )}

      {celebration && <DiscoveryCelebration pokemon={celebration} />}
    </>
  )

  if (isGmRoute) {
    return (
      <>
        <Suspense fallback={<LoadingBlock tone="dark" />}>
          <GmSpace
            section={second}
            sub={segments(path)[2]}
            player={player}
            pokemonByName={pokemonByName}
            attacksByName={attacksByName}
            onImportSuccess={onImportSuccess}
            onOpenMenu={() => setShowMenu(true)}
          />
        </Suspense>
        {dialogs}
      </>
    )
  }

  const backTo = first === 'activites' || first === 'chat' ? '/' : undefined

  return (
    <div className="relative flex flex-col h-full bg-app-bg">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:z-[var(--z-toast)] focus:left-2 focus:top-2 focus:bg-cream focus:text-ink focus:px-3 focus:py-2 focus:rounded-md"
      >
        Aller au contenu
      </a>
      <TopBar
        title={title}
        back={backTo}
        player={player}
        pokedollars={playerItems.pokedollars}
        pokedollarImageUrl={itemsByName.get(POKEDOLLAR_ITEM_NAME)?.image_url}
        showWallet={!!player && open('inventory')}
        chat={chatOpen ? { unread: first === 'chat' ? 0 : unreadCount } : null}
        gm={isAdmin}
        onOpenMenu={() => setShowMenu(true)}
        onLogin={() => setShowLoginModal(true)}
        locked={activityLocked}
      />
      <OfflineBanner />

      <div className="flex flex-1 min-h-0">
        {!activityLocked && <NavBar items={navItems} active={nav} variant="side" />}

        <main id="contenu" className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {first === undefined && (
            <HomeTab
              player={player}
              isAdmin={isAdmin}
              pokemonByName={pokemonByName}
              attacksByName={attacksByName}
              itemsByName={itemsByName}
              playerItems={playerItems}
              evolutionsByPokemonNom={evolutionsByPokemonNom}
              activities={activities}
              canScan={canScan}
              onScan={() => setShowScannerModal(true)}
              onRequestLogin={() => setShowLoginModal(true)}
              onlineAvailable={onlineEnabled && !isMobile}
              onOpenOnline={openOnlineTab}
            />
          )}

          {nav === 'pokedex' && (
            <PokedexTab
              pokemon={pokemon}
              discovered={discovered}
              isAdmin={isAdmin}
              attacksByName={attacksByName}
              pokemonByName={pokemonByName}
              evolutionsByPokemonNom={evolutionsByPokemonNom}
              roster={roster}
              teamFull={teamFull}
              canAddToRoster={!!player}
              onAddToRoster={handleAddToRoster}
              onDiscover={async (p) => {
                await discoverPokemon(p.nom)
                logPokedexDiscovery(p)
              }}
              onUndiscover={(p) => undiscoverPokemon(p.nom)}
              canScan={canScan}
              onScan={() => setShowScannerModal(true)}
              onManualDiscover={() => setShowManualModal(true)}
              openNumero={second ?? null}
            />
          )}

          {nav === 'pokemon' && player && (
            <TeamTab
              player={player}
              pokemonList={pokemon}
              discovered={discovered}
              isAdmin={isAdmin}
              pokemonByName={pokemonByName}
              attacksByName={attacksByName}
              itemsByName={itemsByName}
              playerItems={playerItems}
              evolutionsByPokemonNom={evolutionsByPokemonNom}
              openId={second ? Number(second) : null}
            />
          )}

          {nav === 'sac' && player && (
            <SacTab player={player} items={items} itemsByName={itemsByName} playerItems={playerItems} />
          )}

          {nav === 'carte' && (
            <CarteTab
              parameters={parameters}
              isAdmin={isAdmin}
              pokemonByName={pokemonByName}
              attacksByName={attacksByName}
            />
          )}

          {first === 'activites' && player && activity && (
            <ActivityScreen
              id={activity.id}
              player={player}
              players={players}
              isAdmin={isAdmin}
              roster={roster}
              discoveredPokemon={discovered}
              pokemonByName={pokemonByName}
              attacksByName={attacksByName}
              itemsByName={itemsByName}
              playerItems={playerItems}
              evolutionsByPokemonNom={evolutionsByPokemonNom}
            />
          )}

          {first === 'chat' && player && chatOpen && (
            <ChatScreen
              player={player}
              players={players}
              chat={chat}
              inventory={playerItems.inventory}
              roster={roster}
              pokemonByName={pokemonByName}
              discoveredPokemon={discovered}
              attacksByName={attacksByName}
              itemsByName={itemsByName}
              maxMessageLength={parameters.chat_max_message_length}
              spamLimitPerMinute={parameters.chat_spam_limit_per_minute}
              onSeen={markSeen}
            />
          )}

          {!known && ready && (
            <EmptyState
              tone="dark"
              title="Cette page n'existe pas (ou plus)."
              action={<Button onClick={() => navigate('/')}>Retour à l'accueil</Button>}
            />
          )}
        </main>
      </div>

      {!activityLocked && <NavBar items={navItems} active={nav} variant="bottom" />}

      {dialogs}
    </div>
  )
}
