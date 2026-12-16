import { useEffect, type ComponentProps } from 'react'
import { ChatPopup } from '@/components/chat/ChatPopup'
import { navigate } from './router'

/** Le chat de la campagne, sur sa propre page (`/chat`). L'ouvrir marque les messages comme lus. */
export function ChatScreen({ onSeen, ...props }: Omit<ComponentProps<typeof ChatPopup>, 'onClose'> & { onSeen: () => void }) {
  const count = props.chat.messages.length
  useEffect(() => {
    onSeen()
  }, [count, onSeen])
  return <ChatPopup {...props} onClose={() => navigate('/')} />
}
