"use client"

import { createContext, useContext, type ReactNode } from "react"

// Define the type for the server data
interface ServerData {
  [key: string]: any
}

// Create the context
const ServerDataContext = createContext<ServerData>({})

// Create a provider component
export function ServerDataProvider({ children, data }: { children: ReactNode; data: ServerData }) {
  return <ServerDataContext.Provider value={data}>{children}</ServerDataContext.Provider>
}

// Create a hook to use the context
export function useServerData<T = any>(key?: string): T | undefined {
  const data = useContext(ServerDataContext)
  if (key) {
    return data[key] as T | undefined
  }
  return data as unknown as T
}
