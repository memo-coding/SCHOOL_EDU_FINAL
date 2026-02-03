"use client"

import { Provider } from "react-redux"
import { store } from "@/store"
import { useEffect } from "react"
import { initialize } from "@/store/slices/authSlice"

export function ReduxProvider({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        store.dispatch(initialize())
    }, [])

    return <Provider store={store}>{children}</Provider>
}
