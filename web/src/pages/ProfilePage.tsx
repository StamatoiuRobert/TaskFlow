import { useRef, useState } from 'react'
import { Camera, Check, KeyRound, Mail, Pencil, CalendarDays, Trash2, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { SidebarTrigger } from '@/components/ui/sidebar'
import UserAvatar from '@/components/common/UserAvatar'
import InlineRename from '@/components/common/InlineRename'
import ChangePasswordDialog from '@/components/profile/ChangePasswordDialog'
import ChangeEmailDialog from '@/components/profile/ChangeEmailDialog'
import DoneTasksCard, { ReminderCard } from '@/components/profile/PreferencesCard'
import ThemeCard from '@/components/profile/ThemeCard'
import Masonry from '@/components/common/Masonry'
import { useAppLayout } from '@/hooks/useAppLayout'
import { deleteAvatar, updateAvatar, updateUserCredentials } from '@/api/userApis'
import { errorMessage } from '@/api/client'
import { toAvatarDataUrl } from '@/lib/avatar'

export default function ProfilePage() {
  const { user, setUser } = useAppLayout()
  const fileInput = useRef<HTMLInputElement>(null)

  const [editingName, setEditingName] = useState(false)
  const [busy, setBusy] = useState(false)          // a save is in flight
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [changingPassword, setChangingPassword] = useState(false)
  const [changingEmail, setChangingEmail] = useState(false)

  // Same pattern for every change: one at a time, errors and confirmations in the banner
  const save = async (action: () => Promise<void>, done?: string) => {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await action()
      if (done) setNotice(done)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const rename = (fullName: string) => {
    setEditingName(false)
    save(async () => setUser(await updateUserCredentials({ fullName })))
  }

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    save(async () => setUser(await updateAvatar(await toAvatarDataUrl(file))), 'Profile picture updated')
  }

  const removePhoto = () => save(async () => setUser(await deleteAvatar()), 'Profile picture removed')

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center gap-4 border-b px-6 py-3">
        <SidebarTrigger className="-ml-2" />
        <span className="text-lg font-semibold">Profile</span>
      </header>

      <div className="mx-auto flex w-full max-w-xl lg:max-w-4xl flex-col gap-4 p-6">
        {(error || notice) && (
          <div
            role="status"
            className={
              error
                ? 'flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive'
                : 'flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm'
            }
          >
            {error ? <X className="size-4 shrink-0" /> : <Check className="size-4 shrink-0" />}
            <span className="flex-1">{error ?? notice}</span>
            <Button variant="ghost" size="icon-xs" onPress={() => { setError(null); setNotice(null) }} aria-label="Dismiss">
              <X />
            </Button>
          </div>
        )}

        {/* Photo + name and the account details: one card across the full width.
            Side by side from lg up (with a divider), stacked below that. */}
        <Card>
          <CardContent className="grid gap-6 lg:grid-cols-2 lg:gap-0 lg:divide-x">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left lg:pr-6">
            {/* Picture, with the change-photo button in its bottom-right corner */}
            <div className="relative shrink-0">
              {user ? (
                <UserAvatar
                  name={user.fullName || user.email}
                  avatarUrl={user.avatarUrl}
                  className="size-24"
                  fallbackClassName="text-3xl"
                />
              ) : (
                <Skeleton className="size-24 rounded-full" />
              )}
              <Button
                size="icon-sm"
                onPress={() => fileInput.current?.click()}
                isDisabled={!user || busy}
                aria-label="Change profile picture"
                // Solid at all times: the default hover (bg-primary/80) and the transparent border let
                // the photo show through the button. Darken by mixing instead, and drop the border.
                className="absolute right-0 bottom-0 z-10 rounded-full border-0 bg-clip-border shadow-md ring-4 ring-card hover:bg-[color-mix(in_oklch,var(--primary),black_15%)] active:not-aria-[haspopup]:translate-y-0"
              >
                <Camera />
              </Button>
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                hidden
                onChange={e => {
                  pickPhoto(e.target.files?.[0])
                  e.target.value = ''   // so picking the same file again still fires onChange
                }}
              />
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-1">
              {/* Name, with an edit button that turns it into a text field */}
              <div className="flex min-h-9 items-center justify-center gap-1 sm:justify-start">
                {!user ? (
                  <Skeleton className="h-7 w-40" />
                ) : editingName ? (
                  <InlineRename
                    value={user.fullName}
                    maxLength={100}
                    aria-label="Full name"
                    className="text-2xl font-semibold"
                    onSubmit={rename}
                    onCancel={() => setEditingName(false)}
                  />
                ) : (
                  <>
                    <h1 className="truncate text-2xl font-semibold">{user.fullName || 'No name yet'}</h1>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onPress={() => setEditingName(true)}
                      isDisabled={busy}
                      aria-label="Edit name"
                    >
                      <Pencil />
                    </Button>
                  </>
                )}
              </div>
              {user ? (
                <p className="truncate text-sm text-muted-foreground">{user.email}</p>
              ) : (
                <Skeleton className="mx-auto h-4 w-48 sm:mx-0" />
              )}
              {user?.avatarUrl && (
                <Button
                  variant="link"
                  size="sm"
                  onPress={removePhoto}
                  isDisabled={busy}
                  className="h-auto self-center p-0 text-xs text-muted-foreground hover:text-destructive sm:self-start"
                >
                  <Trash2 /> Remove picture
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3 text-sm max-lg:border-t max-lg:pt-6 lg:pl-6">
            <div>
              <h2 className="text-base font-semibold">Account</h2>
              <p className="text-muted-foreground">Your sign-in details.</p>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="size-4 text-muted-foreground" />
              <span className="text-muted-foreground">Email</span>
              <span className="ml-auto truncate font-medium">{user?.email ?? '…'}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                className="-my-1 shrink-0"
                onPress={() => setChangingEmail(true)}
                isDisabled={!user || busy}
                aria-label="Change email"
              >
                <Pencil />
              </Button>
            </div>
            <div className="flex items-center gap-3">
              <CalendarDays className="size-4 text-muted-foreground" />
              <span className="text-muted-foreground">Member since</span>
              <span className="ml-auto font-medium">
                {user ? new Date(user.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' }) : '…'}
              </span>
            </div>
            <Separator />
            <div className="flex items-center gap-3">
              <KeyRound className="size-4 text-muted-foreground" />
              <span className="text-muted-foreground">Password</span>
              <Button
                variant="outline"
                size="sm"
                className="ml-auto"
                onPress={() => setChangingPassword(true)}
                isDisabled={!user}
              >
                Change password
              </Button>
            </div>
          </div>
          </CardContent>
        </Card>

        {/* The preference cards float: two columns from lg up, each going into the shorter column */}
        <Masonry>
        <DoneTasksCard user={user} busy={busy} save={save} onSaved={setUser} />
        <ReminderCard />
        <ThemeCard />
        </Masonry>
      </div>

      <ChangePasswordDialog
        isOpen={changingPassword}
        onClose={() => setChangingPassword(false)}
        onChanged={() => {
          setChangingPassword(false)
          setError(null)
          setNotice('Password changed')
        }}
      />

      <ChangeEmailDialog
        isOpen={changingEmail}
        currentEmail={user?.email ?? ''}
        onClose={() => setChangingEmail(false)}
        onChanged={updated => {
          setUser(updated)
          setChangingEmail(false)
          setError(null)
          setNotice(`Email changed to ${updated.email}. Sign in with it from now on.`)
        }}
      />
    </div>
  )
}
