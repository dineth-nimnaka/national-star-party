import { Wifi, WifiOff } from 'lucide-react'
import { useNetworkStatus } from '../hooks/useNetworkStatus'

export default function NetworkStatusBadge() {
  const isOnline = useNetworkStatus()

  if (isOnline) {
    return (
      <span className="badge bg-success-500/15 text-success-400">
        <Wifi size={13} /> Online
      </span>
    )
  }

  return (
    <span className="badge bg-warn-500/15 text-warn-400">
      <WifiOff size={13} /> Offline — scans are saving locally
    </span>
  )
}
