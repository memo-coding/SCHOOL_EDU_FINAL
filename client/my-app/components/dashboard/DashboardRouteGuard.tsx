"use client"

import { useEffect, useMemo } from "react"
import { useParams, useRouter } from "next/navigation"
import { useLanguage } from "@/context/LanguageContext"
import { ForbiddenState } from "@/components/shared"
import { useAppSelector } from "@/store/hooks"
import { ROLES } from "@/config/constants"
import { toast } from "sonner"

interface RouteRule {
  pattern: RegExp
  allowedRoles: string[]
}

const ROUTE_RULES: RouteRule[] = [
  { pattern: /^\/dashboard\/users/, allowedRoles: [ROLES.SUPER_ADMIN] },
  { pattern: /^\/dashboard\/students\/requests/, allowedRoles: [ROLES.SUPER_ADMIN] },
  { pattern: /^\/dashboard\/activities/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.STUDENT] },
  { pattern: /^\/dashboard\/reports/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN] },
  { pattern: /^\/dashboard\/staff/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN] },
  { pattern: /^\/dashboard\/finance/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN] },
  { pattern: /^\/dashboard\/fees\/expenses/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN] },
  { pattern: /^\/dashboard\/fees\/approvals/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN] },
  { pattern: /^\/dashboard\/website/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN] },
  { pattern: /^\/dashboard\/classes/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER] },
  { pattern: /^\/dashboard\/students/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER] },
  { pattern: /^\/dashboard\/subjects/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER] },
  { pattern: /^\/dashboard\/attendance/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER] },
  { pattern: /^\/dashboard\/fees(?:\/|$)/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.STUDENT] },
  { pattern: /^\/dashboard\/certificates/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.STUDENT] },
  { pattern: /^\/dashboard\/store/, allowedRoles: [ROLES.STUDENT] },
  { pattern: /^\/dashboard\/library/, allowedRoles: [ROLES.STUDENT] },
  { pattern: /^\/dashboard\/settings/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT] },
  { pattern: /^\/dashboard\/chat/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT] },
  { pattern: /^\/dashboard\/notifications/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT] },
  { pattern: /^\/dashboard\/courses/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT] },
  { pattern: /^\/dashboard\/exams/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT] },
  { pattern: /^\/dashboard\/homework/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT] },
  { pattern: /^\/dashboard\/uploads/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT] },
  { pattern: /^\/dashboard\/schedule/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT] },
  { pattern: /^\/dashboard\/live/, allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT] },
]

export function DashboardRouteGuard({ children }: { children: React.ReactNode }) {
  const { slug } = useParams()
  const router = useRouter()
  const { t } = useLanguage()
  const { user, initialized } = useAppSelector((state) => state.auth)

  const pathname = typeof window !== "undefined" ? window.location.pathname : ""

  const strippedPath = useMemo(() => {
    if (!slug) return pathname
    const prefix = `/${slug}`
    return pathname.startsWith(prefix) ? pathname.slice(prefix.length) || "/" : pathname
  }, [pathname, slug])

  const isForbidden = useMemo(() => {
    if (!initialized || !user?.role) return false

    // system_owner has access to all dashboard routes
    if (user.role === 'system_owner') return false

    for (const rule of ROUTE_RULES) {
      if (rule.pattern.test(strippedPath)) {
        if (!rule.allowedRoles.includes(user.role)) {
          return true
        }
        break
      }
    }
    return false
  }, [strippedPath, user?.role, initialized])

  useEffect(() => {
    if (isForbidden) {
      toast.error(t("unauthorizedAccess"))
    }
  }, [isForbidden])

  if (!initialized) {
    return null
  }

  if (isForbidden) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <ForbiddenState
          title={t("unauthorizedAccess")}
          message={t("forbiddenPageMessage")}
          onReturn={() => router.push(`/${slug}/dashboard`)}
        />
      </div>
    )
  }

  return <>{children}</>
}
