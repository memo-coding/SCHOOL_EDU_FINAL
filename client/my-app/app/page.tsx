import Link from "next/link"
import { GraduationCap, LogIn } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <main className="flex flex-col items-center gap-6 text-center px-6">
        <div className="flex items-center gap-3">
          <GraduationCap className="h-12 w-12 text-primary" />
          <h1 className="text-4xl font-bold tracking-tight">SchoolManager</h1>
        </div>
        <Link href="/login">
          <Button size="lg" className="gap-2 text-lg px-8">
            <LogIn className="h-5 w-5" />
            Login
          </Button>
        </Link>
        <p className="text-muted-foreground max-w-sm">
          Or enter your school&apos;s URL directly, e.g.{" "}
          <code className="bg-muted px-1.5 py-0.5 rounded text-sm">
            /your-school/login
          </code>
        </p>
        <p className="text-xs text-muted-foreground">
          Don&apos;t know your school&apos;s link?{" "}
          <Link href="mailto:support@schoolmanager.com" className="underline">
            Contact support
          </Link>
        </p>
      </main>
    </div>
  )
}
