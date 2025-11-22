# Audio Calling App - WebRTC + Socket.io

A modern audio calling application built with React, Next.js, WebRTC, and Socket.io.

## Project Structure

\`\`\`
project/
├── client/                 # React Next.js frontend
│   ├── app/
│   ├── components/
│   └── public/
└── server/                 # Node.js Express backend
    ├── index.js
    └── package.json
\`\`\`

## Features

- Real-time audio calling with WebRTC
- Multiple participant support (peer-to-peer)
- Room-based meetings with shareable room IDs
- Mic mute/unmute controls
- Speaker on/off controls
- Call duration tracking
- Live participant list with connection status
- Echo cancellation and noise suppression

## Setup Instructions

### Server Setup

1. Navigate to the server folder:
\`\`\`bash
cd server
\`\`\`

2. Install dependencies:
\`\`\`bash
npm install
\`\`\`

3. Start the server:
\`\`\`bash
npm start
\`\`\`

The server will run on `http://localhost:3001`

For development with auto-reload:
\`\`\`bash
npm run dev
\`\`\`

### Client Setup

1. Navigate to the client folder (root of this project)

2. Install dependencies (if not already done):
\`\`\`bash
npm install
\`\`\`

3. Start the development server:
\`\`\`bash
npm run dev
\`\`\`

The client will run on `http://localhost:3000`

## How to Use

1. **Open the app** in your browser at `http://localhost:3000`
2. **Generate or enter a Room ID** - Share this with others to invite them to the meeting
3. **Enter your email address**
4. **Click "Join Meeting"** - You'll join the audio room
5. **Invite others** - Have them use the same Room ID to join
6. **Control your audio** - Use the Mute/Unmute and Speaker controls
7. **End the call** - Click "End Call" to disconnect

## Important Notes

- Make sure both the **server** (port 3001) and **client** (port 3000) are running
- The app requires **microphone permissions** in your browser
- For production deployment, you'll need to:
  - Deploy the Node.js server to a hosting service
  - Update the Socket.io connection URL in `components/join-meeting.tsx`
  - Use HTTPS and proper CORS configuration
  - Set up turn servers for better connectivity behind firewalls

## Technology Stack

- **Frontend**: React, Next.js, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, Socket.io
- **Real-time Communication**: WebRTC, Socket.io
- **Audio Processing**: Web Audio API with echo cancellation

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Opera 76+

All modern browsers with WebRTC and getUserMedia support.

## Troubleshooting

- **"Connection error. Is the server running?"** - Make sure you've started the server on port 3001
- **No audio from participants** - Check microphone permissions and browser settings
- **Echo or feedback** - The app has echo cancellation enabled by default
- **Connection drops** - Check your internet connection; the app will attempt to reconnect

## Future Enhancements

- Add video support
- Screen sharing
- Recording functionality
- Better UI for multiple participants
- Call analytics and statistics
- Mobile app version
