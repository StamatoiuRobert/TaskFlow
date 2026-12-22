import {
    CircleCheck,
    FolderKanban,
    LayoutDashboard,
    ListTodo,
    Search,
    Settings,
    type LucideIcon,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * A static, fake view of the app, shown blurred behind the sign-in / sign-up card.
 * Built from the same shadcn/ui components the real app will use, so it looks like one.
 * No API calls: the visitor isn't signed in yet.
 *
 * It fills its container edge to edge (no max-width): AuthLayout puts it in a
 * `fixed inset-0` layer, which makes it cover the whole screen. That layer is also
 * `inert`, so the buttons in here can't be clicked or focused.
 */

const NAV_ITEMS: { label: string; icon: LucideIcon; active?: boolean; count?: number }[] = [
    { label: "Dashboard", icon: LayoutDashboard },
    { label: "Projects", icon: FolderKanban, active: true, count: 4 },
    { label: "Tasks", icon: ListTodo, count: 11 },
    { label: "Settings", icon: Settings },
];

const PROJECTS = [
    { name: "Website redesign", dot: "bg-indigo-500" },
    { name: "Q1 planning", dot: "bg-emerald-500" },
    { name: "Bug bash", dot: "bg-amber-500" },
    { name: "Mobile app", dot: "bg-rose-500" },
];

const TAG_DOTS = {
    design: "bg-indigo-500",
    backend: "bg-emerald-500",
    urgent: "bg-rose-500",
    research: "bg-sky-500",
    content: "bg-amber-500",
} as const;

type Tag = keyof typeof TAG_DOTS;
type Priority = "Low" | "Medium" | "High";
type BadgeVariant = React.ComponentProps<typeof Badge>["variant"];

const PRIORITY_VARIANTS: Record<Priority, BadgeVariant> = {
    High: "destructive",
    Medium: "secondary",
    Low: "outline",
};

type PreviewTask = { title: string; tags: Tag[]; priority: Priority; lines: number; assignee: string };
type PreviewColumn = { title: string; variant: BadgeVariant; done?: boolean; tasks: PreviewTask[] };

const COLUMNS: PreviewColumn[] = [
    {
        title: "To do",
        variant: "secondary",
        tasks: [
            { title: "Draft homepage wireframes", tags: ["design"], priority: "High", lines: 2, assignee: "AM" },
            { title: "Collect user interviews", tags: ["research"], priority: "Medium", lines: 1, assignee: "JD" },
            { title: "Write release notes", tags: ["content"], priority: "Low", lines: 2, assignee: "SK" },
            { title: "Plan sprint review", tags: ["research", "content"], priority: "Medium", lines: 1, assignee: "AM" },
        ],
    },
    {
        title: "In progress",
        variant: "default",
        tasks: [
            { title: "Auth API endpoints", tags: ["backend", "urgent"], priority: "High", lines: 2, assignee: "JD" },
            { title: "Design system colours", tags: ["design"], priority: "Medium", lines: 1, assignee: "SK" },
            { title: "Fix login redirect", tags: ["backend"], priority: "High", lines: 2, assignee: "JD" },
        ],
    },
    {
        title: "Done",
        variant: "outline",
        done: true,
        tasks: [
            { title: "Set up database", tags: ["backend"], priority: "Medium", lines: 1, assignee: "JD" },
            { title: "Project kickoff", tags: ["content"], priority: "Low", lines: 2, assignee: "AM" },
            { title: "Logo concepts", tags: ["design"], priority: "Low", lines: 1, assignee: "SK" },
            { title: "Competitor research", tags: ["research"], priority: "Medium", lines: 2, assignee: "AM" },
        ],
    },
];

export default function AppPreview() {
    return (
        // h-full min-h-0 overrides SidebarProvider's default min-h-svh, so it fills the fixed layer exactly
        <SidebarProvider className="h-full min-h-0 overflow-hidden bg-background">
            <Sidebar collapsible="none" className="hidden border-r md:flex">
                <SidebarHeader>
                    <div className="flex items-center gap-2 px-2 py-1.5">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <ListTodo className="size-4" />
                        </span>
                        <span className="font-semibold">TaskFlow</span>
                    </div>
                </SidebarHeader>

                <SidebarContent>
                    <SidebarGroup>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {NAV_ITEMS.map(item => (
                                    <SidebarMenuItem key={item.label}>
                                        <SidebarMenuButton isActive={item.active}>
                                            <item.icon />
                                            <span>{item.label}</span>
                                        </SidebarMenuButton>
                                        {item.count !== undefined && <SidebarMenuBadge>{item.count}</SidebarMenuBadge>}
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>

                    <SidebarGroup>
                        <SidebarGroupLabel>Projects</SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {PROJECTS.map((project, i) => (
                                    <SidebarMenuItem key={project.name}>
                                        <SidebarMenuButton isActive={i === 0}>
                                            <span className={`size-2.5 shrink-0 rounded-full ${project.dot}`} />
                                            <span>{project.name}</span>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                </SidebarContent>

                <SidebarFooter>
                    <div className="flex items-center gap-2 px-2 py-1.5">
                        <Avatar>
                            <AvatarFallback>JD</AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col text-sm leading-tight">
                            <span className="font-medium">Jane Doe</span>
                            <span className="text-xs text-muted-foreground">jane@taskflow.app</span>
                        </div>
                    </div>
                </SidebarFooter>
            </Sidebar>

            {/* Main column */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex items-center gap-4 border-b px-6 py-3">
                    <span className="text-lg font-semibold">Website redesign</span>
                    <Separator orientation="vertical" className="h-5" />
                    <Badge variant="outline">
                        <span className="size-2 rounded-full bg-indigo-500" />
                        11 tasks
                    </Badge>

                    <div className="relative ml-auto w-64">
                        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input placeholder="Search tasks..." className="pl-8" />
                    </div>
                    <AvatarGroup>
                        {["JD", "AM", "SK"].map(initials => (
                            <Avatar key={initials} size="sm">
                                <AvatarFallback>{initials}</AvatarFallback>
                            </Avatar>
                        ))}
                    </AvatarGroup>
                </header>

                {/* Board: flex-1 + min-h-0 so it takes the rest of the height and the columns reach the bottom */}
                <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
                    {COLUMNS.map(column => (
                        <section key={column.title} className="flex h-full flex-col gap-3 rounded-xl bg-muted/50 p-3">
                            <div className="flex items-center gap-2 px-1">
                                <Badge variant={column.variant}>
                                    {column.done && <CircleCheck />}
                                    {column.title}
                                </Badge>
                                <span className="text-xs text-muted-foreground">{column.tasks.length}</span>
                            </div>

                            {column.tasks.map(task => (
                                <Card key={task.title} size="sm" className="shadow-sm">
                                    <CardHeader>
                                        <CardTitle>{task.title}</CardTitle>
                                        <CardAction>
                                            <Badge variant={PRIORITY_VARIANTS[task.priority]}>{task.priority}</Badge>
                                        </CardAction>
                                    </CardHeader>
                                    <CardContent className="flex flex-col gap-2">
                                        {Array.from({ length: task.lines }, (_, i) => (
                                            <Skeleton key={i} className={`h-2 ${i === 0 ? "w-11/12" : "w-2/3"}`} />
                                        ))}
                                    </CardContent>
                                    <CardFooter className="gap-1.5">
                                        {task.tags.map(tag => (
                                            <Badge key={tag} variant="outline">
                                                <span className={`size-2 rounded-full ${TAG_DOTS[tag]}`} />
                                                {tag}
                                            </Badge>
                                        ))}
                                        <Avatar size="sm" className="ml-auto">
                                            <AvatarFallback>{task.assignee}</AvatarFallback>
                                        </Avatar>
                                    </CardFooter>
                                </Card>
                            ))}
                        </section>
                    ))}
                </div>
            </div>
        </SidebarProvider>
    );
}
