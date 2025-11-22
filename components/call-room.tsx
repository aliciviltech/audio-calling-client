"use client"

import { useState, useEffect, useRef } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { PhoneOff, Mic, MicOff, Users, Volume2, VolumeX } from "lucide-react"
import type { MediaStreamAudioTrack } from "types"

interface CallRoomProps {
  roomId: string
  email: string
  socket: any
  onEndCall: () => void
}

interface Peer {
  id: string
  email: string
  peerConnection: RTCPeerConnection
  audioTrack?: MediaStreamAudioTrack
}

export default function CallRoom({ roomId, email, socket, onEndCall }: CallRoomProps) {
  const [isMicOn, setIsMicOn] = useState(true)
  const [isSpeakerOn, setIsSpeakerOn] = useState(true)
  const [peers, setPeers] = useState<Peer[]>([])
  const [callDuration, setCallDuration] = useState(0)
  const localStreamRef = useRef<MediaStream | null>(null)
  const peersRef = useRef<Map<string, Peer>>(new Map())
  const audioElementsRef = useRef<Map<string, HTMLAudioElement>>(new Map())

  // Initialize local audio stream
  useEffect(() => {
    const initializeAudio = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        })
        localStreamRef.current = stream
      } catch (err) {
        console.error("Failed to get audio stream:", err)
      }
    }

    initializeAudio()

    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  // Setup socket listeners for WebRTC signaling
  useEffect(() => {
    if (!socket) return

    socket.on("user-joined", async (data: any) => {
      await createPeerConnection(data.userId, data.email, true)
    })

    socket.on("offer", async (data: any) => {
      await handleOffer(data)
    })

    socket.on("answer", async (data: any) => {
      await handleAnswer(data)
    })

    socket.on("ice-candidate", async (data: any) => {
      await handleIceCandidate(data)
    })

    socket.on("user-left", (data: any) => {
      handleUserLeft(data.userId)
    })

    socket.on("room-users", async (data: any) => {
      for (const user of data.users) {
        if (user.id !== socket.id) {
          await createPeerConnection(user.id, user.email, false)
        }
      }
    })

    return () => {
      socket.off("user-joined")
      socket.off("offer")
      socket.off("answer")
      socket.off("ice-candidate")
      socket.off("user-left")
      socket.off("room-users")
    }
  }, [socket])

  // Call timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCallDuration((prev) => prev + 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const createPeerConnection = async (peerId: string, peerEmail: string, initiator: boolean) => {
    const peerConnection = new RTCPeerConnection({
      iceServers: [{ urls: ["stun:stun.l.google.com:19302"] }, { urls: ["stun:stun1.l.google.com:19302"] }],
    })

    // Add local audio tracks
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        peerConnection.addTrack(track, localStreamRef.current!)
      })
    }

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      const remoteStream = event.streams[0]
      const audioElement = document.createElement("audio")
      audioElement.srcObject = remoteStream
      audioElement.autoplay = true
      audioElement.controls = false
      audioElement.style.display = "none"
      document.body.appendChild(audioElement)
      audioElementsRef.current.set(peerId, audioElement)
    }

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("ice-candidate", {
          to: peerId,
          candidate: event.candidate,
        })
      }
    }

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      if (
        peerConnection.connectionState === "failed" ||
        peerConnection.connectionState === "disconnected" ||
        peerConnection.connectionState === "closed"
      ) {
        handleUserLeft(peerId)
      }
    }

    const peer: Peer = {
      id: peerId,
      email: peerEmail,
      peerConnection,
    }

    peersRef.current.set(peerId, peer)
    setPeers(Array.from(peersRef.current.values()))

    if (initiator) {
      const offer = await peerConnection.createOffer()
      await peerConnection.setLocalDescription(offer)
      socket.emit("offer", {
        to: peerId,
        offer,
      })
    }
  }

  const handleOffer = async (data: any) => {
    let peer = peersRef.current.get(data.from)

    if (!peer) {
      await createPeerConnection(data.from, data.email, false)
      peer = peersRef.current.get(data.from)!
    }

    await peer.peerConnection.setRemoteDescription(new RTCSessionDescription(data.offer))
    const answer = await peer.peerConnection.createAnswer()
    await peer.peerConnection.setLocalDescription(answer)
    socket.emit("answer", {
      to: data.from,
      answer,
    })
  }

  const handleAnswer = async (data: any) => {
    const peer = peersRef.current.get(data.from)
    if (peer) {
      await peer.peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer))
    }
  }

  const handleIceCandidate = async (data: any) => {
    const peer = peersRef.current.get(data.from)
    if (peer) {
      try {
        await peer.peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate))
      } catch (err) {
        console.error("Error adding ICE candidate:", err)
      }
    }
  }

  const handleUserLeft = (peerId: string) => {
    const peer = peersRef.current.get(peerId)
    if (peer) {
      peer.peerConnection.close()
      peersRef.current.delete(peerId)

      const audioElement = audioElementsRef.current.get(peerId)
      if (audioElement) {
        audioElement.remove()
        audioElementsRef.current.delete(peerId)
      }

      setPeers(Array.from(peersRef.current.values()))
    }
  }

  const toggleMic = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !track.enabled
      })
      setIsMicOn(!isMicOn)
    }
  }

  const toggleSpeaker = () => {
    audioElementsRef.current.forEach((audio) => {
      audio.muted = !audio.muted
    })
    setIsSpeakerOn(!isSpeakerOn)
  }

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl bg-slate-800/50 border-slate-700">
        <div className="p-8">
          {/* Call Header */}
          <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-700">
            <div>
              <h2 className="text-2xl font-bold text-white">AudioCall - Room</h2>
              <p className="text-sm text-slate-400 mt-1">ID: {roomId}</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-mono font-bold text-blue-400">{formatTime(callDuration)}</p>
              <p className="text-xs text-slate-400 mt-1">Call Duration</p>
            </div>
          </div>

          {/* Participants Section */}
          <div className="mb-8">
            <div className="flex items-center mb-4">
              <Users className="w-5 h-5 text-blue-400 mr-2" />
              <h3 className="text-lg font-semibold text-white">Participants ({peers.length + 1})</h3>
            </div>

            <div className="space-y-2">
              {/* You */}
              <div className="bg-slate-700/50 rounded-lg p-4 border border-slate-600">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-white">{email}</p>
                    <p className="text-xs text-slate-400">(You)</p>
                  </div>
                  <div className="flex gap-2">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-500/20 text-blue-300">
                      Connected
                    </span>
                  </div>
                </div>
              </div>

              {/* Other Participants */}
              {peers.map((peer) => (
                <div key={peer.id} className="bg-slate-700/50 rounded-lg p-4 border border-slate-600">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-white">{peer.email}</p>
                      <p className="text-xs text-slate-400">
                        {peer.peerConnection.connectionState === "connected"
                          ? "Connected"
                          : peer.peerConnection.connectionState}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          peer.peerConnection.connectionState === "connected"
                            ? "bg-green-500/20 text-green-300"
                            : "bg-yellow-500/20 text-yellow-300"
                        }`}
                      >
                        {peer.peerConnection.connectionState === "connected" ? "Active" : "Connecting..."}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Controls */}
          <div className="flex gap-4 justify-center">
            <Button
              onClick={toggleMic}
              className={`flex items-center gap-2 px-6 py-2 rounded-lg font-semibold transition-all ${
                isMicOn ? "bg-blue-600 hover:bg-blue-700 text-white" : "bg-red-600 hover:bg-red-700 text-white"
              }`}
            >
              {isMicOn ? (
                <>
                  <Mic className="w-5 h-5" />
                  Mute
                </>
              ) : (
                <>
                  <MicOff className="w-5 h-5" />
                  Unmute
                </>
              )}
            </Button>

            <Button
              onClick={toggleSpeaker}
              className={`flex items-center gap-2 px-6 py-2 rounded-lg font-semibold transition-all ${
                isSpeakerOn ? "bg-blue-600 hover:bg-blue-700 text-white" : "bg-red-600 hover:bg-red-700 text-white"
              }`}
            >
              {isSpeakerOn ? (
                <>
                  <Volume2 className="w-5 h-5" />
                  Speaker On
                </>
              ) : (
                <>
                  <VolumeX className="w-5 h-5" />
                  Speaker Off
                </>
              )}
            </Button>

            <Button
              onClick={onEndCall}
              className="flex items-center gap-2 px-6 py-2 rounded-lg font-semibold bg-red-600 hover:bg-red-700 text-white transition-all"
            >
              <PhoneOff className="w-5 h-5" />
              End Call
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
