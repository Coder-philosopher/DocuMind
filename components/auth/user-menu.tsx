"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, Gauge, Shield, LayoutDashboard, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface SessionUser {
  name?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
}

function initials(user: SessionUser): string {
  const source = user.name?.trim() || user.email?.trim() || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export function UserMenu({ user }: { user: SessionUser }) {
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    try {
      setSigningOut(true);
      const res = await fetch("/api/auth/signout", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Sign out failed");
      }
      toast.success("Signed out");
      window.location.href = "/";
    } catch (error) {
      setSigningOut(false);
      toast.error(error instanceof Error ? error.message : "Sign out failed");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full"
          aria-label="Account menu"
        >
          <Avatar className="h-8 w-8 border">
            {user.avatarUrl ? (
              <AvatarImage src={user.avatarUrl} alt={user.name ?? "User avatar"} />
            ) : null}
            <AvatarFallback className="text-xs font-semibold">
              {initials(user)}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium">{user.name ?? "Signed in"}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/app">
              <LayoutDashboard className="h-4 w-4" /> Workspace
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/dashboard">
              <Gauge className="h-4 w-4" /> My usage
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/usage">
              <Gauge className="h-4 w-4" /> Global usage
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/privacy">
              <Shield className="h-4 w-4" /> Privacy
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={(event) => {
            event.preventDefault();
            if (!signingOut) void signOut();
          }}
          disabled={signingOut}
          className="text-destructive focus:text-destructive"
        >
          {signingOut ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4" />
          )}
          {signingOut ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
