"use client"

import { useEffect, useRef, useState } from "react"
import { LoadingSpinner } from "@/components/shared"

interface LivePlayerProps {
    roomId: string
    displayName: string
    title: string
    subject?: string
    isTeacher?: boolean
    onClose?: () => void
}

declare global {
    interface Window {
        JitsiMeetExternalAPI: any
    }
}

export default function LivePlayer({
    roomId,
    displayName,
    title,
    subject,
    isTeacher = false,
    onClose
}: LivePlayerProps) {
    const containerRef = useRef<HTMLDivElement>(null)
    const [api, setApi] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        // Load Jitsi Script
        const script = document.createElement("script")
        script.src = "https://meet.jit.si/external_api.js"
        script.async = true
        script.onload = () => {
            if (containerRef.current) {
                const options = {
                    roomName: `SchoolManager_${roomId}`,
                    width: "100%",
                    height: "100%",
                    parentNode: containerRef.current,
                    userInfo: {
                        displayName: displayName,
                        email: `${displayName.replace(/\s+/g, '_').toLowerCase()}@schoolmanager.local`,
                        moderator: true
                    },
                    configOverwrite: {
                        startWithAudioMuted: !isTeacher,
                        startWithVideoMuted: !isTeacher,
                        disableModeratorIndicator: true,
                        enableWelcomePage: false,
                        enableClosePage: false,
                        prejoinPageEnabled: false,
                        requireDisplayName: false,
                        enableUserRolesBasedOnToken: false,
                        enableInsecureRoomNameWarning: false,
                        disableInviteFunctions: false,
                        doNotStoreRoom: true,
                        enableNoisyMicDetection: false,
                        startAudioOnly: false,
                        enableLobbyChat: false,
                        hideConferenceSubject: false,
                        // Disable authentication and moderator requirements
                        disableProfile: false,
                        enableFeaturesBasedOnToken: false,
                        hideConferenceTimer: false,
                        // Allow everyone to start the conference
                        subject: title,
                    },
                    interfaceConfigOverwrite: {
                        TOOLBAR_BUTTONS: [
                            'microphone', 'camera', 'closedcaptions', 'desktop', 'fullscreen',
                            'fodeviceselection', 'hangup', 'profile', 'chat', 'recording',
                            'livestreaming', 'etherpad', 'sharedvideo', 'settings', 'raisehand',
                            'videoquality', 'filmstrip', 'invite', 'feedback', 'stats', 'shortcuts',
                            'tileview', 'videobackgroundblur', 'download', 'help', 'mute-everyone',
                            'security'
                        ],
                        DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
                        SHOW_JITSI_WATERMARK: false,
                        SHOW_WATERMARK_FOR_GUESTS: false,
                        HIDE_INVITE_MORE_HEADER: false,
                    }
                }
                const jitsiApi = new window.JitsiMeetExternalAPI("meet.jit.si", options)

                jitsiApi.addEventListener("videoConferenceLeft", () => {
                    if (onClose) onClose()
                })

                setApi(jitsiApi)
                setIsLoading(false)
            }
        }
        document.body.appendChild(script)

        return () => {
            if (api) api.dispose()
            document.body.removeChild(script)
        }
    }, [roomId, displayName, isTeacher, onClose])

    return (
        <div className="relative w-full h-[600px] bg-black rounded-3xl overflow-hidden shadow-2xl border-4 border-primary/20">
            {isLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/10 backdrop-blur-sm z-10">
                    <LoadingSpinner />
                    <p className="mt-4 text-sm font-medium animate-pulse">Initializing Secure Live Stream...</p>
                </div>
            )}
            <div ref={containerRef} className="w-full h-full" />
        </div>
    )
}
