"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Phone, Users } from "lucide-react"
import { io } from "socket.io-client"

interface JoinMeetingProps {
  onJoin: (roomId: string, email: string, socket: any) => void
}

export default function JoinMeeting({ onJoin }: JoinMeetingProps) {
  const [roomId, setRoomId] = useState("")
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const handleJoin = async () => {
    if (!roomId.trim() || !email.trim()) {
      setError("Please fill in all fields")
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || "https://audio-calling-server.vercel.app/"
      const socket = io(socketUrl, {
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
      })

      socket.on("connect", () => {
        socket.emit("join-room", { roomId, email })
        onJoin(roomId, email, socket)
      })

      socket.on("connect_error", (error) => {
        setError("Connection error. Please check if the server is running.")
        setIsLoading(false)
      })
    } catch (err) {
      setError("Failed to connect to server")
      setIsLoading(false)
    }
  }

  const handleGenerateRoom = () => {
    const newRoomId = Math.random().toString(36).substring(2, 9).toUpperCase()
    setRoomId(newRoomId)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-slate-800/50 border-slate-700">
        <div className="p-8">
          {/* Header */}
          <div className="flex items-center justify-center mb-8">
            <div className="bg-blue-500 p-3 rounded-lg mr-3">
              <Phone className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">AudioCall</h1>
              <p className="text-sm text-slate-400">Crystal clear audio meetings</p>
            </div>
          </div>

          {/* Room Info */}
          <div className="bg-slate-700/50 rounded-lg p-4 mb-6 border border-slate-600">
            <div className="flex items-center text-slate-300 text-sm">
              <Users className="w-4 h-4 mr-2 text-blue-400" />
              <span>Share your room ID with others to invite them</span>
            </div>
          </div>

          {/* Room ID Input */}
          <div className="mb-5">
            <label className="block text-sm font-medium text-white mb-2">Room ID</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                placeholder="Enter or generate room ID"
                className="flex-1 px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
              />
              <Button
                onClick={handleGenerateRoom}
                variant="outline"
                className="border-slate-600 hover:bg-slate-700 bg-transparent"
              >
                Generate
              </Button>
            </div>
          </div>

          {/* Email Input */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-white mb-2">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your.email@example.com"
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500 rounded-lg text-sm text-red-200">{error}</div>
          )}

          {/* Join Button */}
          <Button
            onClick={handleJoin}
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition-all"
          >
            {isLoading ? (
              <span className="flex items-center">
                <span className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                Connecting...
              </span>
            ) : (
              "Join Meeting"
            )}
          </Button>

          {/* Info Footer */}
          <p className="text-center text-xs text-slate-500 mt-6">Connected to server</p>
        </div>
      </Card>
    </div>
  )
}
