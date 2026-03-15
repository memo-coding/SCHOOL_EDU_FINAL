"use client"

import { useState } from "react"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

interface AvatarSelectionProps {
    gender: 'male' | 'female'
    currentAvatar?: string
    onSelect: (avatarUrl: string) => void
    maleAvatars?: string[]
    femaleAvatars?: string[]
}

const DEFAULT_MALE_AVATARS = [
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Aiden",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Max",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Jack",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Leo",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Mason"
]

const DEFAULT_FEMALE_AVATARS = [
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Jade",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Luna",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Maya",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Zoe",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Willow"
]

export function AvatarSelection({ gender, currentAvatar, onSelect, maleAvatars, femaleAvatars }: AvatarSelectionProps) {
    const avatars = gender === 'female'
        ? (femaleAvatars && femaleAvatars.length > 0 ? femaleAvatars : DEFAULT_FEMALE_AVATARS)
        : (maleAvatars && maleAvatars.length > 0 ? maleAvatars : DEFAULT_MALE_AVATARS)

    return (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
            {avatars.map((url) => (
                <button
                    key={url}
                    type="button"
                    onClick={() => onSelect(url)}
                    className={cn(
                        "relative rounded-full aspect-square border-4 overflow-hidden transition-all hover:scale-105 active:scale-95",
                        currentAvatar === url ? "border-primary shadow-lg" : "border-transparent hover:border-primary/30"
                    )}
                >
                    <img src={url} alt="Avatar" className="w-full h-full object-cover" />
                    {currentAvatar === url && (
                        <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                            <div className="bg-primary text-primary-foreground rounded-full p-1 shadow-md">
                                <Check className="w-4 h-4" />
                            </div>
                        </div>
                    )}
                </button>
            ))}
        </div>
    )
}
