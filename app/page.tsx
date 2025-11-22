"use client"

import { useState } from "react"
import JoinMeeting from "@/components/join-meeting"
import CallRoom from "@/components/call-room"

export default function Home() {
  const [isInCall, setIsInCall] = useState(false)
  const [callData, setCallData] = useState({
    roomId: "",
    email: "",
    socket: null as any,
  })

  const handleJoinMeeting = (roomId: string, email: string, socket: any) => {
    setCallData({ roomId, email, socket })
    setIsInCall(true)
  }

  const handleEndCall = () => {
    if (callData.socket) {
      callData.socket.emit("leave-room", callData.roomId)
      callData.socket.disconnect()
    }
    setIsInCall(false)
    setCallData({ roomId: "", email: "", socket: null })
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {!isInCall ? (
        <JoinMeeting onJoin={handleJoinMeeting} />
      ) : (
        <CallRoom roomId={callData.roomId} email={callData.email} socket={callData.socket} onEndCall={handleEndCall} />
      )}
    </main>
  )
}
