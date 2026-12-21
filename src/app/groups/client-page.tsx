"use client"

import { useState, useEffect, useMemo } from 'react'
import { NewGroupDialog } from '@/components/group/NewGroupDialog'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { useLanguage } from '@/context/language-context'
import { guestStorage } from '@/lib/guest-storage'
import { deleteGroup } from '@/app/actions/group'
import { Trash2, Calendar, Clock, Archive } from 'lucide-react'
import { toast } from '@/components/ui/toaster'
import { confirmAction } from '@/components/ui/confirm-dialog'
import { PendingInviteJoin } from '@/components/group/pending-invite-join'
import { intlLocale } from '@/utils/currency'

export function GroupsClientPage({ initialGroups, isGuest }: { initialGroups: any[], isGuest: boolean }) {
  const { t, language } = useLanguage()
  const [groups, setGroups] = useState<any[]>(initialGroups)

  useEffect(() => {
    if (isGuest) {
      setGroups(guestStorage.getGroups())
    }
  }, [isGuest])

  const handleDelete = async (e: React.MouseEvent, groupId: string) => {
    e.preventDefault()
    e.stopPropagation()
    
    const ok = await confirmAction({ title: t('common.confirm_delete_group'), confirmLabel: t('common.delete'), destructive: true })
    if (!ok) return

    if (isGuest) {
      guestStorage.deleteGroup(groupId)
      setGroups(guestStorage.getGroups())
    } else {
      const result = await deleteGroup(groupId)
      if (result.success) {
        setGroups(prev => prev.filter(g => g.id !== groupId))
      } else {
        toast.error(t(result.error || 'errors.group_delete_error'))
      }
    }
  }

  // Closed groups (archived by their creator) are listed apart and don't count towards the 5 active groups.
  const { activeGroups, closedGroups } = useMemo(() => ({
    activeGroups: groups.filter(g => !g.archived_at),
    closedGroups: groups.filter(g => !!g.archived_at),
  }), [groups])

  const renderGroupList = (groupList: any[], title?: string, icon?: React.ReactNode, dimmed?: boolean) => (
    <div className={`mb-10 lg:mb-12 animate-in fade-in slide-in-from-bottom-4 duration-500 ${dimmed ? 'opacity-60' : ''}`}>
      {title && (
        <div className="flex items-center gap-3 mb-6 px-1">
          <div className="p-2 rounded-xl bg-accent text-link">
            {icon}
          </div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">{title}</h2>
          <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent ml-2" />
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {groupList.map((group) => (
          <Link key={group.id} href={`/groups/${group.id}`} className="group relative">
            <Card className="hover:shadow-2xl hover:shadow-primary/5 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer h-full bg-card border-border rounded-[2rem] overflow-hidden group-hover:border-primary/50">
              <CardHeader className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 rounded-2xl bg-muted group-hover:bg-accent transition-colors">
                    <Calendar className="h-5 w-5 text-muted-foreground group-hover:text-link transition-colors" />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => handleDelete(e, group.id)}
                    className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-danger-light rounded-xl transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <CardTitle className="text-xl font-bold text-card-foreground mb-2 group-hover:text-link transition-colors leading-tight">
                  {group.name}
                </CardTitle>
                <CardDescription className="flex items-center gap-2 text-muted-foreground font-medium text-xs">
                  <Clock className="h-3.5 w-3.5" />
                  {new Date(group.created_at).toLocaleDateString(intlLocale(language), {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </CardDescription>
              </CardHeader>
              <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4 sm:py-12 min-h-screen">
      {!isGuest && <PendingInviteJoin />}
      <div className="flex flex-col sm:flex-row items-center justify-between mb-12 gap-6 bg-muted/50 p-6 sm:p-8 rounded-[2.5rem] border border-border backdrop-blur-sm">
        <div className="text-center sm:text-left">
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground flex flex-col sm:flex-row items-center gap-3">
            {t('groups.title')}
            {isGuest && (
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-accent text-link ring-2 ring-primary/10">
                {t('web.guest_badge')}
              </span>
            )}
          </h1>
          <p className="text-muted-foreground mt-3 max-w-md font-medium">
            {t('groups.description')}
          </p>
        </div>
        <div className="shrink-0 scale-110 sm:scale-125 mx-auto sm:mx-0">
          <NewGroupDialog isGuest={isGuest} />
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="text-center py-20 sm:py-32 border-2 border-dashed rounded-[3rem] bg-muted/20 border-border animate-in zoom-in-95 duration-500">
           <div className="inline-flex p-6 rounded-[2rem] bg-muted mb-6 text-muted-foreground">
             <LayoutGrid className="h-10 w-10" />
           </div>
          <h3 className="text-xl font-bold text-foreground mb-2">{t('groups.no_groups')}</h3>
          <p className="text-muted-foreground max-w-sm mx-auto font-medium">
            {t('groups.no_groups_desc')}
          </p>
        </div>
      ) : (
        <>
          {activeGroups.length > 0 && renderGroupList(activeGroups)}
          {closedGroups.length > 0 && renderGroupList(closedGroups, t('groups.closed_groups'), <Archive className="h-5 w-5" />, true)}
        </>
      )}
    </div>
  )
}

function LayoutGrid(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </svg>
  )
}
